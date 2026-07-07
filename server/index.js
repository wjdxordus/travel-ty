const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

const TRIP_START = '2026-07-31';
const TRIP_END = '2026-08-05';

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// ---------- Photos ----------

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('이미지 파일만 업로드할 수 있어요.'));
    }
    cb(null, true);
  },
});

app.get('/api/photos', (req, res) => {
  const rows = db.prepare('SELECT * FROM photos ORDER BY created_at DESC').all();
  res.json(rows);
});

app.post('/api/photos', (req, res) => {
  upload.array('photo', 20)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: '사진 파일이 필요해요.' });
    }
    const { caption = '', uploaded_by = 'both' } = req.body;
    const insert = db.prepare(
      'INSERT INTO photos (filename, original_name, caption, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const rows = req.files.map((file) => {
      const created_at = new Date().toISOString();
      const info = insert.run(file.filename, file.originalname, caption, uploaded_by, created_at);
      return db.prepare('SELECT * FROM photos WHERE id = ?').get(info.lastInsertRowid);
    });
    res.status(201).json(rows);
  });
});

app.delete('/api/photos/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM photos WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: '사진을 찾을 수 없어요.' });
  }
  db.prepare('DELETE FROM photos WHERE id = ?').run(req.params.id);
  fs.unlink(path.join(UPLOAD_DIR, row.filename), () => {});
  res.json({ ok: true });
});

// ---------- Schedules ----------

function isValidDate(date) {
  return typeof date === 'string' && date >= TRIP_START && date <= TRIP_END;
}

app.get('/api/schedules', (req, res) => {
  const { date } = req.query;
  if (date) {
    const rows = db
      .prepare('SELECT * FROM schedules WHERE date = ? ORDER BY start_time ASC, id ASC')
      .all(date);
    return res.json(rows);
  }
  const rows = db
    .prepare('SELECT * FROM schedules ORDER BY date ASC, start_time ASC, id ASC')
    .all();
  res.json(rows);
});

app.post('/api/schedules', (req, res) => {
  const { date, start_time, end_time = null, title, memo = '', person = 'both' } = req.body || {};
  if (!isValidDate(date)) {
    return res.status(400).json({ error: `날짜는 ${TRIP_START} ~ ${TRIP_END} 사이여야 해요.` });
  }
  if (!start_time || !title) {
    return res.status(400).json({ error: '시작 시간과 제목은 필수예요.' });
  }
  const created_at = new Date().toISOString();
  const info = db
    .prepare(
      'INSERT INTO schedules (date, start_time, end_time, title, memo, person, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(date, start_time, end_time, title, memo, person, created_at);
  const row = db.prepare('SELECT * FROM schedules WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

app.put('/api/schedules/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM schedules WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: '일정을 찾을 수 없어요.' });
  }
  const {
    date = existing.date,
    start_time = existing.start_time,
    end_time = existing.end_time,
    title = existing.title,
    memo = existing.memo,
    person = existing.person,
  } = req.body || {};
  if (!isValidDate(date)) {
    return res.status(400).json({ error: `날짜는 ${TRIP_START} ~ ${TRIP_END} 사이여야 해요.` });
  }
  if (!start_time || !title) {
    return res.status(400).json({ error: '시작 시간과 제목은 필수예요.' });
  }
  db.prepare(
    'UPDATE schedules SET date=?, start_time=?, end_time=?, title=?, memo=?, person=? WHERE id=?'
  ).run(date, start_time, end_time, title, memo, person, req.params.id);
  const row = db.prepare('SELECT * FROM schedules WHERE id = ?').get(req.params.id);
  res.json(row);
});

app.delete('/api/schedules/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM schedules WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: '일정을 찾을 수 없어요.' });
  }
  db.prepare('DELETE FROM schedules WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/trip-info', (req, res) => {
  res.json({ start: TRIP_START, end: TRIP_END });
});

app.listen(PORT, () => {
  console.log(`Travel diary server running on port ${PORT}`);
});
