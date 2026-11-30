import express from 'express';
import { db } from '../db.js';
import {
  attachOptionalUser,
  hashPassword,
  signToken,
  verifyPassword,
} from '../middleware/auth.js';

const router = express.Router();

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

router.get('/me', attachOptionalUser, (req, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  res.json({ user: sanitizeUser(req.user) });
});

router.post('/register', (req, res) => {
  const { fullName, email, password, confirmPassword } = req.body || {};

  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Full Name is required (minimum 2 characters).' });
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const createdAt = new Date().toISOString();
  const passwordHash = hashPassword(password);
  const result = db
    .prepare(
      'INSERT INTO users (full_name, email, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)'
    )
    .run(cleanName, cleanEmail, passwordHash, 'user', createdAt);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: sanitizeUser(user) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanEmail || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (!user.is_active) {
    return res.status(403).json({
      error: 'This account has been deactivated by an administrator.',
    });
  }

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

router.post('/demo', (req, res) => {
  const { role } = req.body || {};
  const targetEmail = role === 'admin' ? 'admin@truescan.ai' : 'user@truescan.ai';
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(targetEmail);

  if (!user) {
    return res.status(404).json({ error: 'Demo account is not available.' });
  }
  if (!user.is_active) {
    db.prepare('UPDATE users SET is_active = 1 WHERE id = ?').run(user.id);
    user.is_active = 1;
  }

  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

router.post('/logout', (_req, res) => {
  res.json({ ok: true });
});

export default router;
