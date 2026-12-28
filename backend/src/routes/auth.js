import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { getJwtSecret, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
    }

    const [rows] = await pool.query(
      'SELECT id, username, password_hash, full_name FROM admins WHERE username = ? LIMIT 1',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
    }

    const admin = rows[0];
    const ok = await bcrypt.compare(password, admin.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, fullName: admin.full_name },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.json({
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        fullName: admin.full_name,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, full_name FROM admins WHERE id = ? LIMIT 1',
      [req.admin.id]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Tài khoản không còn tồn tại.' });
    }
    const admin = rows[0];
    return res.json({
      admin: {
        id: admin.id,
        username: admin.username,
        fullName: admin.full_name,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/password', requireAdmin, async (req, res, next) => {
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới cần tối thiểu 6 ký tự.' });
    }

    const [rows] = await pool.query('SELECT id, password_hash FROM admins WHERE id = ? LIMIT 1', [
      req.admin.id,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    }

    const matched = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!matched) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không đúng.' });
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [nextHash, req.admin.id]);
    return res.json({ message: 'Đổi mật khẩu thành công.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
