const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();

router.post('/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ error: '전화번호와 비밀번호를 입력해주세요.' });
  }

  const db = req.app.get('db');
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
  if (!user) {
    return res.status(401).json({ error: '계정을 찾을 수 없습니다.' });
  }

  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: '비밀번호가 일치하지 않습니다.' });
  }

  const token = jwt.sign(
    { id: user.id, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.json({ data: { token, user: { id: user.id, name: user.name, role: user.role } } });
});

module.exports = router;
