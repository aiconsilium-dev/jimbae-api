const express = require('express');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

// GET /api/my/cases — 내 사건 목록
router.get('/cases', authenticate, (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM cases WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ data: rows });
});

// GET /api/my/cases/:id — 사건 상세
router.get('/cases/:id', authenticate, (req, res) => {
  const db = req.app.get('db');
  const row = db.prepare('SELECT * FROM cases WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!row) return res.status(404).json({ error: '사건을 찾을 수 없습니다.' });
  res.json({ data: row });
});

// GET /api/my/cases/:id/timeline
router.get('/cases/:id/timeline', authenticate, (req, res) => {
  const db = req.app.get('db');
  const c = db.prepare('SELECT id FROM cases WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!c) return res.status(404).json({ error: '사건을 찾을 수 없습니다.' });
  const rows = db.prepare('SELECT * FROM case_timeline WHERE case_id = ? ORDER BY date DESC').all(req.params.id);
  res.json({ data: rows });
});

// GET /api/my/cases/:id/documents
router.get('/cases/:id/documents', authenticate, (req, res) => {
  const db = req.app.get('db');
  const c = db.prepare('SELECT id FROM cases WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!c) return res.status(404).json({ error: '사건을 찾을 수 없습니다.' });
  const rows = db.prepare('SELECT * FROM case_documents WHERE case_id = ? ORDER BY created_at DESC').all(req.params.id);
  res.json({ data: rows });
});

module.exports = router;
