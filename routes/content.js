const express = require('express');
const crypto = require('crypto');
const { authenticate, requireAdmin } = require('../middleware/auth');
const router = express.Router();

const TABLES = {
  services: { table: 'services', fields: ['title', 'description', 'targets', 'sort_order', 'is_active'] },
  faqs: { table: 'faqs', fields: ['question', 'answer', 'sort_order', 'is_active'] },
  cases: { table: 'success_cases', fields: ['category', 'title', 'description', 'region', 'duration_days', 'strategy', 'is_published'] },
  attorneys: { table: 'attorneys', fields: ['name', 'title', 'education', 'career', 'photo_url', 'sort_order', 'is_active'] },
  pricing: { table: 'pricing', fields: ['plan_name', 'price', 'includes', 'note', 'is_active'] },
};

// PUT /api/admin/content/:type/:id — 콘텐츠 수정
router.put('/:type/:id', authenticate, requireAdmin, (req, res) => {
  const config = TABLES[req.params.type];
  if (!config) return res.status(400).json({ error: '지원하지 않는 콘텐츠 유형입니다.' });

  const db = req.app.get('db');
  const existing = db.prepare(`SELECT * FROM ${config.table} WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: '항목을 찾을 수 없습니다.' });

  const updates = [];
  const values = [];
  config.fields.forEach(f => {
    if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
  });

  if (updates.length === 0) return res.status(400).json({ error: '수정할 내용이 없습니다.' });

  values.push(req.params.id);
  db.prepare(`UPDATE ${config.table} SET ${updates.join(', ')} WHERE id = ?`).run(...values);
  res.json({ success: true });
});

// POST /api/admin/content/:type — 콘텐츠 추가
router.post('/:type', authenticate, requireAdmin, (req, res) => {
  const config = TABLES[req.params.type];
  if (!config) return res.status(400).json({ error: '지원하지 않는 콘텐츠 유형입니다.' });

  const db = req.app.get('db');
  const id = crypto.randomUUID();
  const cols = ['id'];
  const placeholders = ['?'];
  const values = [id];

  config.fields.forEach(f => {
    if (req.body[f] !== undefined) {
      cols.push(f);
      placeholders.push('?');
      values.push(req.body[f]);
    }
  });

  db.prepare(`INSERT INTO ${config.table} (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`).run(...values);
  res.status(201).json({ data: { id }, success: true });
});

// DELETE /api/admin/content/:type/:id — 콘텐츠 삭제
router.delete('/:type/:id', authenticate, requireAdmin, (req, res) => {
  const config = TABLES[req.params.type];
  if (!config) return res.status(400).json({ error: '지원하지 않는 콘텐츠 유형입니다.' });

  const db = req.app.get('db');
  const result = db.prepare(`DELETE FROM ${config.table} WHERE id = ?`).run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: '항목을 찾을 수 없습니다.' });
  res.json({ success: true });
});

module.exports = router;
