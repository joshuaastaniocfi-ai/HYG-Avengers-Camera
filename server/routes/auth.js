const express = require('express');
const jwt = require('jsonwebtoken');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  const { passcode } = req.body;
  const expectedPasscode = process.env.ADMIN_PASSCODE || 'doomsday2026';

  if (!passcode || passcode !== expectedPasscode) {
    return res.status(401).json({ message: 'Invalid admin passcode' });
  }

  const token = jwt.sign(
    { role: 'admin' },
    process.env.JWT_SECRET || 'doomsday_dev_secret',
    { expiresIn: '12h' }
  );

  res.json({ token, expiresIn: '12h' });
});

router.get('/verify', requireAdmin, (_req, res) => {
  res.json({ valid: true, role: 'admin' });
});

module.exports = router;
