const express = require('express');
const crypto = require('crypto');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

// GET /api/admin/cases — 수임 사건 리스트
router.get('/', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = '';
  const params = [];
  if (status) { where = 'WHERE c.status = ?'; params.push(status); }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM cases c ${where}`).get(...params).cnt;
  const rows = db.prepare(`
    SELECT c.*, a.name as attorney_name
    FROM cases c LEFT JOIN attorneys a ON c.attorney_id = a.id
    ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), offset);

  res.json({ data: rows, pagination: { total, page: parseInt(page), limit: parseInt(limit) } });
});

// POST /api/admin/cases — 수임 등록
router.post('/', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const { user_id, consultation_id, attorney_id, case_number, court, property_type, property_address, tenant_name, monthly_rent, deposit, overdue_months, status, fee_amount } = req.body;

  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO cases (id, user_id, consultation_id, attorney_id, case_number, court, property_type, property_address, tenant_name, monthly_rent, deposit, overdue_months, status, fee_amount, started_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`)
    .run(id, user_id || null, consultation_id || null, attorney_id || null, case_number || null, court || null, property_type || null, property_address || null, tenant_name || null, monthly_rent || null, deposit || null, overdue_months || null, status || '상담', fee_amount || 2200000);

  res.status(201).json({ data: { id }, success: true });
});

// PUT /api/admin/cases/:id — 사건 수정
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const existing = db.prepare('SELECT * FROM cases WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: '사건을 찾을 수 없습니다.' });

  const fields = ['attorney_id', 'case_number', 'court', 'property_type', 'property_address', 'tenant_name', 'monthly_rent', 'deposit', 'overdue_months', 'status', 'fee_amount', 'fee_paid', 'completed_at'];
  const updates = [];
  const values = [];
  fields.forEach(f => {
    if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
  });

  if (updates.length === 0) return res.status(400).json({ error: '수정할 내용이 없습니다.' });

  values.push(req.params.id);
  db.prepare(`UPDATE cases SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ success: true });
});

// POST /api/admin/cases/:id/timeline — 타임라인 추가
router.post('/:id/timeline', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const c = db.prepare('SELECT id FROM cases WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: '사건을 찾을 수 없습니다.' });

  const { stage, title, description, date } = req.body;
  if (!title) return res.status(400).json({ error: '제목은 필수입니다.' });

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO case_timeline (id, case_id, stage, title, description, date) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, req.params.id, stage || null, title, description || null, date || new Date().toISOString());
  res.status(201).json({ data: { id }, success: true });
});

// POST /api/admin/cases/:id/documents — 서류 업로드 (메타데이터만)
router.post('/:id/documents', authenticate, requireAdmin, (req, res) => {
  const db = req.app.get('db');
  const c = db.prepare('SELECT id FROM cases WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ error: '사건을 찾을 수 없습니다.' });

  const { doc_type, file_name, file_url, file_size } = req.body;
  if (!file_name) return res.status(400).json({ error: '파일명은 필수입니다.' });

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO case_documents (id, case_id, doc_type, file_name, file_url, file_size, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, req.params.id, doc_type || null, file_name, file_url || null, file_size || null, req.user.id);
  res.status(201).json({ data: { id }, success: true });
});

module.exports = router;
