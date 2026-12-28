import './config/env.js';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureDatabaseAndTables, pool, seedInitialData } from './config/db.js';
import authRoutes from './routes/auth.js';
import specialtyRoutes from './routes/specialties.js';
import examRoutes from './routes/exams.js';
import zoomRoutes, { getPriorityZoomData } from './routes/zooms.js';
import settingsRoutes, { getSiteSettings } from './routes/settings.js';
import candidateRoutes from './routes/candidates.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '0.0.0.0';

const rawCors = (process.env.CORS_ORIGIN || '').trim();
const corsOrigins =
  !rawCors || rawCors === '*'
    ? true
    : rawCors
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

app.set('trust proxy', 1);
app.use(
  cors({
    origin: Array.isArray(corsOrigins) && corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/specialties', specialtyRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/zooms', zoomRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/candidates', candidateRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Không tìm thấy API endpoint.' });
});

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const frontendDistDir = path.resolve(__dirname, '../../frontend/dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
if (fs.existsSync(frontendIndexHtml)) {
  const rawIndexTemplate = fs.readFileSync(frontendIndexHtml, 'utf8');

  // Serve static assets (JS/CSS/images) without auto-serving raw index.html on "/"
  app.use(express.static(frontendDistDir, { index: false }));

  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/api' || req.path.startsWith('/uploads/')) {
      return next();
    }
    try {
      const [settings, priorityZoom] = await Promise.all([
        getSiteSettings(),
        getPriorityZoomData().catch(() => null),
      ]);
      let html = rawIndexTemplate;

      if (settings.appName) {
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(settings.appName)}</title>`);
      }
      if (settings.appDescription) {
        html = html.replace(
          /<meta\s+name="description"[\s\S]*?\/>/i,
          `<meta name="description" content="${escapeHtmlAttr(settings.appDescription)}" />`
        );
      }
      if (settings.logoUrl) {
        const safeLogo = escapeHtmlAttr(settings.logoUrl);
        html = html.replace(
          /<link\s+rel="icon"[\s\S]*?\/>/i,
          `<link rel="icon" href="${safeLogo}" />\n    <link rel="apple-touch-icon" href="${safeLogo}" />`
        );
      }

      const safeSettingsJson = JSON.stringify(settings).replace(/</g, '\\u003c');
      const safeZoomJson = JSON.stringify(priorityZoom).replace(/</g, '\\u003c');
      html = html.replace(
        '</head>',
        `    <script>window.__SITE_SETTINGS__ = ${safeSettingsJson}; window.__INITIAL_ZOOM__ = ${safeZoomJson};</script>\n  </head>`
      );

      res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.type('html').send(html);
    } catch {
      res.sendFile(frontendIndexHtml);
    }
  });
}

app.use((err, _req, res, _next) => {
  console.error('[api error]', err);
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Tệp ảnh vượt quá dung lượng cho phép.' });
  }
  const status = err?.status || 500;
  return res.status(status).json({
    message: err?.message || 'Đã có lỗi xảy ra trên máy chủ.',
  });
});

async function start() {
  try {
    await ensureDatabaseAndTables();
    await seedInitialData();
    app.listen(PORT, HOST, () => {
      console.log(`[backend] API server listening on http://${HOST}:${PORT}`);
      if (fs.existsSync(frontendIndexHtml)) {
        console.log(`[backend] Serving frontend build from ${frontendDistDir}`);
      }
    });
  } catch (err) {
    console.error('[backend] Failed to connect to MySQL or initialize schema:', err.message);
    process.exit(1);
  }
}

start();
