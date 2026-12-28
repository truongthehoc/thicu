import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureDatabaseAndTables, pool, seedInitialData } from './config/db.js';
import authRoutes from './routes/auth.js';
import examRoutes from './routes/exams.js';
import zoomRoutes from './routes/zooms.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 4000);
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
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
app.use('/api/exams', examRoutes);
app.use('/api/zooms', zoomRoutes);

app.use((err, _req, res, _next) => {
  console.error('[api error]', err);
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Ảnh QR vượt quá dung lượng tối đa 2MB.' });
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
    app.listen(PORT, () => {
      console.log(`[backend] API server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[backend] Failed to connect to MySQL or initialize schema:', err.message);
    process.exit(1);
  }
}

start();
