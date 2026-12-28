import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'thicu_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
};

export const pool = mysql.createPool(dbConfig);

function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysISO(baseISO, days) {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export async function ensureDatabaseAndTables() {
  // Attempt to create database if user has permission (e.g. local root)
  try {
    const conn = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      charset: 'utf8mb4',
      allowPublicKeyRetrieval: true,
    });
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.end();
  } catch {
    // Non-root users with pre-created DB (like Docker thicu_user) skip CREATE DATABASE
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      username VARCHAR(64) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      full_name VARCHAR(120) NOT NULL DEFAULT 'Quản trị viên',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_admins_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS exams (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      code VARCHAR(50) NULL,
      name VARCHAR(255) NOT NULL,
      group_name VARCHAR(120) NULL,
      url VARCHAR(1000) NOT NULL,
      note VARCHAR(500) NULL,
      qr_mode ENUM('auto', 'upload') NOT NULL DEFAULT 'auto',
      qr_image_url VARCHAR(500) NULL,
      sort_order INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_exams_group (group_name),
      KEY idx_exams_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS zoom_sessions (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      session_date DATE NOT NULL,
      start_time VARCHAR(10) NULL,
      end_time VARCHAR(10) NULL,
      url VARCHAR(1000) NOT NULL,
      meeting_id VARCHAR(64) NULL,
      passcode VARCHAR(64) NULL,
      note TEXT NULL,
      is_pinned TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_zoom_date (session_date),
      KEY idx_zoom_pinned (is_pinned)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function seedInitialData({ forceDemo = false } = {}) {
  const defaultUsername = process.env.ADMIN_DEFAULT_USERNAME || 'admin';
  const defaultPassword = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
  const defaultName = process.env.ADMIN_DEFAULT_NAME || 'Quản trị viên';

  const [existingAdmins] = await pool.query('SELECT id FROM admins LIMIT 1');
  if (existingAdmins.length === 0) {
    const hash = await bcrypt.hash(defaultPassword, 10);
    await pool.query(
      'INSERT INTO admins (username, password_hash, full_name) VALUES (?, ?, ?)',
      [defaultUsername, hash, defaultName]
    );
    console.log(`[seed] Created default admin account: ${defaultUsername} / ${defaultPassword}`);
  }

  const [existingExams] = await pool.query('SELECT COUNT(*) AS total FROM exams');
  if (forceDemo || existingExams[0].total === 0) {
    if (forceDemo) await pool.query('DELETE FROM exams');
    const demoExams = [
      ['CK-NOI01', 'Nội khoa tổng quát', 'Nội khoa', 'https://exam.congty.vn/thi/noi-khoa-tong-quat', 'Ca sáng 08:30 - 10:00 • Thời gian làm bài 90 phút', 1],
      ['CK-TIM02', 'Tim mạch can thiệp', 'Nội khoa', 'https://exam.congty.vn/thi/tim-mach-can-thiep', 'Ca sáng 08:30 - 10:00 • Đề trắc nghiệm + tình huống', 2],
      ['CK-NG01', 'Ngoại khoa tổng quát', 'Ngoại khoa', 'https://exam.congty.vn/thi/ngoai-khoa-tong-quat', 'Ca sáng 09:00 - 10:30 • Phòng thi số 02', 3],
      ['CK-CTCH', 'Chấn thương chỉnh hình', 'Ngoại khoa', 'https://exam.congty.vn/thi/chan-thuong-chinh-hinh', 'Ca chiều 13:30 - 15:00 • Phòng thi số 03', 4],
      ['CK-NHI01', 'Nhi khoa', 'Sản - Nhi', 'https://exam.congty.vn/thi/nhi-khoa', 'Ca chiều 13:30 - 15:00 • Thí sinh mang theo thẻ dự thi', 5],
      ['CK-SAN01', 'Sản phụ khoa', 'Sản - Nhi', 'https://exam.congty.vn/thi/san-phu-khoa', 'Ca chiều 14:00 - 15:30 • Phòng thi số 04', 6],
      ['CK-DALIEU', 'Da liễu', 'Chuyên khoa lẻ', 'https://exam.congty.vn/thi/da-lieu', 'Ca sáng 10:30 - 11:30 • Có câu hỏi hình ảnh', 7],
      ['CK-CDHA', 'Chẩn đoán hình ảnh', 'Cận lâm sàng', 'https://exam.congty.vn/thi/chan-doan-hinh-anh', 'Ca chiều 15:30 - 16:45 • Khuyến nghị mở trên laptop/tablet', 8],
    ];
    await pool.query(
      'INSERT INTO exams (code, name, group_name, url, note, sort_order) VALUES ?',
      [demoExams]
    );
    console.log(`[seed] Inserted ${demoExams.length} sample specialties`);
  }

  const [existingZooms] = await pool.query('SELECT COUNT(*) AS total FROM zoom_sessions');
  if (forceDemo || existingZooms[0].total === 0) {
    if (forceDemo) await pool.query('DELETE FROM zoom_sessions');
    const today = getLocalTodayISO();
    const demoZooms = [
      [
        'Phòng Zoom Giám sát thi — Ca Sáng (Nội & Ngoại)',
        today,
        '08:00',
        '11:30',
        'https://zoom.us/j/84219034421',
        '842 1903 4421',
        '202688',
        'Thí sinh đăng nhập trước 15 phút, bật camera liên tục và đổi tên: [Mã CK] - [Họ tên].',
        0,
      ],
      [
        'Phòng Zoom Giám sát thi — Ca Chiều (Sản - Nhi & Cận lâm sàng)',
        today,
        '13:15',
        '16:45',
        'https://zoom.us/j/89544120073',
        '895 4412 0073',
        '668899',
        'Hỗ trợ kỹ thuật trực tiếp trong phòng chờ Breakout Room số 1.',
        0,
      ],
      [
        'Phòng Zoom Ngày 2 — Thi thực hành & Vấn đáp',
        addDaysISO(today, 1),
        '08:15',
        '11:00',
        'https://zoom.us/j/91300487215',
        '913 0048 7215',
        '123456',
        'Chia phòng theo chuyên khoa sau khi điểm danh xong.',
        0,
      ],
      [
        'Phòng Zoom Tổng kết & Giải đáp sau kỳ thi',
        addDaysISO(today, 3),
        '14:00',
        '16:00',
        'https://zoom.us/j/94722105638',
        '947 2210 5638',
        '998877',
        'Dành cho thí sinh và hội đồng chấm thi.',
        0,
      ],
      [
        'Hướng dẫn quy chế thi & Kiểm tra thiết bị',
        addDaysISO(today, -1),
        '19:30',
        '20:30',
        'https://zoom.us/j/80155239840',
        '801 5523 9840',
        '001122',
        'Buổi tập huấn trước ngày thi chính thức.',
        0,
      ],
    ];
    await pool.query(
      'INSERT INTO zoom_sessions (title, session_date, start_time, end_time, url, meeting_id, passcode, note, is_pinned) VALUES ?',
      [demoZooms]
    );
    console.log(`[seed] Inserted ${demoZooms.length} sample Zoom sessions`);
  }
}
