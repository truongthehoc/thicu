import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

function getDefaultTodayISO() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function isValidDateISO(val) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(val || ''));
}

function expandDateRange(startISO, endISO, maxDays = 90) {
  const [sy, sm, sd] = startISO.split('-').map(Number);
  const [ey, em, ed] = endISO.split('-').map(Number);
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;

  const totalDays = Math.floor((end - start) / 86400000) + 1;
  if (totalDays > maxDays) return { error: `Chỉ hỗ trợ tạo lặp tối đa ${maxDays} ngày một lần.` };

  const dates = [];
  for (let i = 0; i < totalDays; i += 1) {
    const dt = new Date(start + i * 86400000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
  }
  return { dates };
}

function normalizeUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

function formatZoomRow(row) {
  return {
    id: row.id,
    title: row.title,
    date: String(row.session_date).slice(0, 10),
    startTime: row.start_time || '',
    endTime: row.end_time || '',
    url: row.url,
    meetingId: row.meeting_id || '',
    passcode: row.passcode || '',
    note: row.note || '',
    isPinned: Boolean(row.is_pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getPriorityZoomData(rawToday) {
  const today = isValidDateISO(rawToday) ? rawToday : getDefaultTodayISO();
  const [rows] = await pool.query(
    'SELECT * FROM zoom_sessions ORDER BY session_date ASC, start_time ASC, id ASC'
  );
  const items = rows.map(formatZoomRow);

  const todayList = items.filter((z) => z.date === today);
  const pinnedUpcoming = items.find((z) => z.isPinned && z.date > today);
  const upcomingList = items.filter((z) => z.date > today);

  let mode = 'empty';
  let sessions = [];

  if (todayList.length > 0) {
    // Automatically prioritize today's Zoom sessions whenever today has Zoom link(s)
    const pinnedToday = todayList.find((z) => z.isPinned);
    mode = 'today';
    sessions = pinnedToday
      ? [pinnedToday, ...todayList.filter((z) => z.id !== pinnedToday.id)]
      : todayList;
  } else if (pinnedUpcoming) {
    mode = 'pinned';
    sessions = [pinnedUpcoming];
  } else if (upcomingList.length > 0) {
    mode = 'upcoming';
    const nextDate = upcomingList[0].date;
    sessions = upcomingList.filter((z) => z.date === nextDate);
  }

  return {
    today,
    mode,
    active: sessions[0] || null,
    sessions,
  };
}

// Public: priority Zoom for Dashboard (Today first -> Pinned upcoming -> Nearest upcoming)
router.get('/priority', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    const data = await getPriorityZoomData(req.query.today);
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

// Public: list all Zoom sessions with optional status/date filter
router.get('/', async (req, res, next) => {
  try {
    const today = isValidDateISO(req.query.today) ? req.query.today : getDefaultTodayISO();
    const filterDate = isValidDateISO(req.query.date) ? req.query.date : '';
    const status = String(req.query.status || 'all');

    const [allRows] = await pool.query(
      'SELECT * FROM zoom_sessions ORDER BY session_date ASC, start_time ASC, id ASC'
    );
    const allItems = allRows.map(formatZoomRow);

    const summary = {
      total: allItems.length,
      today: allItems.filter((z) => z.date === today).length,
      upcoming: allItems.filter((z) => z.date > today).length,
      past: allItems.filter((z) => z.date < today).length,
    };

    const items = allItems.filter((z) => {
      if (filterDate && z.date !== filterDate) return false;
      if (status === 'today') return z.date === today;
      if (status === 'upcoming') return z.date > today;
      if (status === 'past') return z.date < today;
      return true;
    });

    return res.json({ today, items, summary });
  } catch (err) {
    return next(err);
  }
});

// Admin: create Zoom session (supports single day or date range repeat: date -> endDate)
router.post('/', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const title = String(req.body?.title || '').trim();
    const date = String(req.body?.date || '').trim();
    const rawEndDate = String(req.body?.endDate || '').trim();
    const endDate = rawEndDate || date;
    const startTime = String(req.body?.startTime || '').trim() || null;
    const endTime = String(req.body?.endTime || '').trim() || null;
    const url = normalizeUrl(req.body?.url);
    const meetingId = String(req.body?.meetingId || '').trim() || null;
    const passcode = String(req.body?.passcode || '').trim() || null;
    const note = String(req.body?.note || '').trim() || null;
    const isPinned = Boolean(req.body?.isPinned);

    if (!title || !isValidDateISO(date) || !isValidDateISO(endDate) || !url) {
      return res.status(400).json({ message: 'Vui lòng nhập tên phòng, khoảng ngày hợp lệ và đường dẫn Zoom.' });
    }

    const range = expandDateRange(date, endDate, 90);
    if (!range) {
      return res.status(400).json({ message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.' });
    }
    if (range.error) {
      return res.status(400).json({ message: range.error });
    }

    const today = getDefaultTodayISO();
    const pinDate = isPinned
      ? range.dates.includes(today)
        ? today
        : range.dates[0]
      : null;

    await conn.beginTransaction();
    if (isPinned) {
      await conn.query('UPDATE zoom_sessions SET is_pinned = 0 WHERE is_pinned = 1');
    }

    const insertedIds = [];
    for (const sessionDate of range.dates) {
      const [result] = await conn.query(
        `INSERT INTO zoom_sessions (title, session_date, start_time, end_time, url, meeting_id, passcode, note, is_pinned)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          title,
          sessionDate,
          startTime,
          endTime,
          url,
          meetingId,
          passcode,
          note,
          pinDate === sessionDate ? 1 : 0,
        ]
      );
      insertedIds.push(result.insertId);
    }
    await conn.commit();

    const [rows] = await pool.query(
      'SELECT * FROM zoom_sessions WHERE id IN (?) ORDER BY session_date ASC, id ASC',
      [insertedIds]
    );
    const items = rows.map(formatZoomRow);
    return res.status(201).json({
      item: items[0],
      items,
      createdCount: items.length,
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: update Zoom session
router.put('/:id', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID lịch Zoom không hợp lệ.' });
    }

    const title = String(req.body?.title || '').trim();
    const date = String(req.body?.date || '').trim();
    const startTime = String(req.body?.startTime || '').trim() || null;
    const endTime = String(req.body?.endTime || '').trim() || null;
    const url = normalizeUrl(req.body?.url);
    const meetingId = String(req.body?.meetingId || '').trim() || null;
    const passcode = String(req.body?.passcode || '').trim() || null;
    const note = String(req.body?.note || '').trim() || null;
    const isPinned = Boolean(req.body?.isPinned);

    if (!title || !isValidDateISO(date) || !url) {
      return res.status(400).json({ message: 'Vui lòng nhập tên phòng, ngày hợp lệ và đường dẫn Zoom.' });
    }

    const [existing] = await conn.query('SELECT id FROM zoom_sessions WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy buổi Zoom.' });
    }

    await conn.beginTransaction();
    if (isPinned) {
      await conn.query('UPDATE zoom_sessions SET is_pinned = 0 WHERE is_pinned = 1 AND id <> ?', [id]);
    }
    await conn.query(
      `UPDATE zoom_sessions
       SET title = ?, session_date = ?, start_time = ?, end_time = ?, url = ?, meeting_id = ?, passcode = ?, note = ?, is_pinned = ?
       WHERE id = ?`,
      [title, date, startTime, endTime, url, meetingId, passcode, note, isPinned ? 1 : 0, id]
    );
    await conn.commit();

    const [rows] = await pool.query('SELECT * FROM zoom_sessions WHERE id = ?', [id]);
    return res.json({ item: formatZoomRow(rows[0]) });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: toggle pin priority
router.patch('/:id/pin', requireAdmin, async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID lịch Zoom không hợp lệ.' });
    }

    const [rows] = await conn.query('SELECT id, is_pinned FROM zoom_sessions WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy buổi Zoom.' });
    }

    const nextPinned = rows[0].is_pinned ? 0 : 1;
    await conn.beginTransaction();
    await conn.query('UPDATE zoom_sessions SET is_pinned = 0 WHERE is_pinned = 1');
    if (nextPinned === 1) {
      await conn.query('UPDATE zoom_sessions SET is_pinned = 1 WHERE id = ?', [id]);
    }
    await conn.commit();

    const [updated] = await pool.query('SELECT * FROM zoom_sessions WHERE id = ?', [id]);
    return res.json({ item: formatZoomRow(updated[0]) });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

// Admin: delete Zoom session
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'ID lịch Zoom không hợp lệ.' });
    }

    const [result] = await pool.query('DELETE FROM zoom_sessions WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy buổi Zoom.' });
    }
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
