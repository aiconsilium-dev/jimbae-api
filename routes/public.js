const express = require('express');
const crypto = require('crypto');
const router = express.Router();

// POST /api/consultations — 상담문의 접수
router.post('/consultations', (req, res) => {
  const { name, phone, email, property_type, property_address, description } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ error: '이름과 전화번호는 필수입니다.' });
  }
  const db = req.app.get('db');
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO consultations (id, name, phone, email, property_type, property_address, description) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(id, name, phone, email || null, property_type || null, property_address || null, description || null);
  res.status(201).json({ data: { id }, success: true });
});

// GET /api/content/services
router.get('/content/services', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY sort_order').all();
  res.json({ data: rows });
});

// GET /api/content/faqs
router.get('/content/faqs', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM faqs WHERE is_active = 1 ORDER BY sort_order').all();
  res.json({ data: rows });
});

// GET /api/content/cases — 성공사례
router.get('/content/cases', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM success_cases WHERE is_published = 1 ORDER BY published_at DESC').all();
  res.json({ data: rows });
});

// GET /api/content/attorneys
router.get('/content/attorneys', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM attorneys WHERE is_active = 1 ORDER BY sort_order').all();
  res.json({ data: rows });
});

// GET /api/content/pricing
router.get('/content/pricing', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM pricing WHERE is_active = 1').all();
  res.json({ data: rows });
});

// GET /api/content/hero
router.get('/content/hero', (req, res) => {
  const db = req.app.get('db');
  const row = db.prepare('SELECT * FROM hero_settings WHERE is_active = 1 LIMIT 1').get();
  res.json({ data: row || null });
});

// GET /api/content/process
router.get('/content/process', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT * FROM process_steps ORDER BY sort_order').all();
  res.json({ data: rows });
});

// GET /api/settings
router.get('/settings', (req, res) => {
  const db = req.app.get('db');
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const settings = {};
  rows.forEach(r => { settings[r.key] = r.value; });
  res.json({ data: settings });
});

module.exports = router;
