const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

// GET /api/admin/dashboard — KPI
router.get('/dashboard', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');

  const totalConsultations = db.prepare('SELECT COUNT(*) as cnt FROM consultations').get().cnt;
  const pendingConsultations = db.prepare("SELECT COUNT(*) as cnt FROM consultations WHERE status = '미확인'").get().cnt;
  const totalCases = db.prepare('SELECT COUNT(*) as cnt FROM cases').get().cnt;
  const activeCases = db.prepare("SELECT COUNT(*) as cnt FROM cases WHERE status NOT IN ('완료', '종결')").get().cnt;
  const completedCases = db.prepare("SELECT COUNT(*) as cnt FROM cases WHERE status IN ('완료', '종결')").get().cnt;
  const totalRevenue = db.prepare('SELECT COALESCE(SUM(fee_amount), 0) as total FROM cases WHERE fee_paid = 1').get().total;

  const recentConsultations = db.prepare('SELECT * FROM consultations ORDER BY created_at DESC LIMIT 5').all();
  const recentCases = db.prepare('SELECT * FROM cases ORDER BY created_at DESC LIMIT 5').all();

  res.json({
    data: {
      kpi: { totalConsultations, pendingConsultations, totalCases, activeCases, completedCases, totalRevenue },
      recentConsultations,
      recentCases,
    }
  });
});

// GET /api/admin/consultations — 상담문의 리스트 (필터/페이징)
router.get('/consultations', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = '';
  const params = [];
  if (status) { where = 'WHERE status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM consultations ${where}`).get(...params).cnt;
  const rows = db.prepare(`SELECT * FROM consultations ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, parseInt(limit), offset);

  res.json({ data: rows, pagination: { total, page: parseInt(page), limit: parseInt(limit) } });
});

// PUT /api/admin/consultations/:id — 상태 변경/메모
router.put('/consultations/:id', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const existing = db.prepare('SELECT * FROM consultations WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: '상담문의를 찾을 수 없습니다.' });

  const { status, admin_memo } = req.body;
  const updates = [];
  const values = [];
  if (status !== undefined) { updates.push('status = ?'); values.push(status); }
  if (admin_memo !== undefined) { updates.push('admin_memo = ?'); values.push(admin_memo); }

  if (updates.length === 0) return res.status(400).json({ error: '수정할 내용이 없습니다.' });

  values.push(req.params.id);
  db.prepare(`UPDATE consultations SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ success: true });
});

// PUT /api/admin/hero — 히어로 수정
router.put('/hero', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const hero = db.prepare('SELECT * FROM hero_settings WHERE is_active = 1 LIMIT 1').get();
  if (!hero) return res.status(404).json({ error: '히어로 설정을 찾을 수 없습니다.' });

  const fields = ['main_copy', 'sub_copy', 'description', 'cta_text', 'bg_image_url'];
  const updates = [];
  const values = [];
  fields.forEach(f => {
    if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
  });

  if (updates.length === 0) return res.status(400).json({ error: '수정할 내용이 없습니다.' });

  values.push(hero.id);
  db.prepare(`UPDATE hero_settings SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ success: true });
});

// PUT /api/admin/settings — 사이트 설정 수정
router.put('/settings', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const stmt = db.prepare("INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))");
  const updates = db.transaction((entries) => {
    for (const [key, value] of entries) {
      stmt.run(key, value);
    }
  });
  updates(Object.entries(req.body));
  res.json({ success: true });
});

module.exports = router;
