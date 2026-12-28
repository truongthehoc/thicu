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
import zoomRoutes from './routes/zooms.js';
import settingsRoutes from './routes/settings.js';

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

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Không tìm thấy API endpoint.' });
});

const frontendDistDir = path.resolve(__dirname, '../../frontend/dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
if (fs.existsSync(frontendIndexHtml)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path === '/api' || req.path.startsWith('/uploads/')) {
      return next();
    }
    return res.sendFile(frontendIndexHtml);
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
