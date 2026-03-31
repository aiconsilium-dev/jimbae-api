const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ── 미들웨어 ──
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// ── DB 연결 ──
const dbPath = process.env.DB_PATH || path.join(__dirname, 'db', 'jimbae.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
app.set('db', db);

// ── 라우트 ──
const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const myRoutes = require('./routes/consultations');
const casesRoutes = require('./routes/cases');
const contentRoutes = require('./routes/content');
const adminRoutes = require('./routes/admin');

// Public
app.use('/api', publicRoutes);

// Auth
app.use('/api/auth', authRoutes);

// User (내 사건)
app.use('/api/my', myRoutes);

// Admin
app.use('/api/admin', adminRoutes);
app.use('/api/admin/cases', casesRoutes);
app.use('/api/admin/content', contentRoutes);

// ── 헬스체크 ──
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── 404 ──
app.use((req, res) => {
  res.status(404).json({ error: '요청한 API를 찾을 수 없습니다.' });
});

// ── 에러 핸들러 ──
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ error: '서버 오류가 발생했습니다.' });
});

// ── 서버 시작 ──
app.listen(PORT, () => {
  console.log(`🚀 짐빼 API 서버 시작 — http://localhost:${PORT}`);
  console.log(`   DB: ${dbPath}`);
});

// ── 종료 처리 ──
process.on('SIGINT', () => { db.close(); process.exit(0); });
process.on('SIGTERM', () => { db.close(); process.exit(0); });
