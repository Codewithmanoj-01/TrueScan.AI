import express from 'express';
import { db, setSetting } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { getActiveGeminiKey } from '../services/GeminiAnalysisService.js';

const router = express.Router();

router.use(requireAdmin);

router.get('/stats', (_req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  const activeUsers = db.prepare('SELECT COUNT(*) AS c FROM users WHERE is_active = 1').get().c;
  const totalArticles = db.prepare('SELECT COUNT(*) AS c FROM articles').get().c;

  const classRows = db
    .prepare('SELECT classification, COUNT(*) AS count FROM articles GROUP BY classification')
    .all();

  const counts = {
    'Likely Real': 0,
    'Likely Fake': 0,
    'Suspicious': 0,
  };
  for (const row of classRows) {
    counts[row.classification] = row.count;
  }

  const pct = (count) => (totalArticles > 0 ? Math.round((count / totalArticles) * 1000) / 10 : 0);

  const categoryRows = db
    .prepare('SELECT category, COUNT(*) AS count FROM articles GROUP BY category ORDER BY count DESC, category ASC')
    .all();

  const categoryDistribution = categoryRows.map((row) => ({
    category: row.category,
    count: row.count,
    pct: pct(row.count),
  }));

  res.json({
    totalUsers,
    activeUsers,
    totalArticles,
    breakdown: {
      likelyReal: { count: counts['Likely Real'], pct: pct(counts['Likely Real']) },
      likelyFake: { count: counts['Likely Fake'], pct: pct(counts['Likely Fake']) },
      suspicious: { count: counts['Suspicious'], pct: pct(counts['Suspicious']) },
    },
    categoryDistribution,
    geminiConfigured: Boolean(getActiveGeminiKey()),
  });
});

router.get('/users', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.created_at,
              (SELECT COUNT(*) FROM articles a WHERE a.user_id = u.id) AS submission_count
       FROM users u
       ORDER BY datetime(u.created_at) DESC, u.id ASC`
    )
    .all();

  res.json({
    users: rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
      submissionCount: r.submission_count,
    })),
  });
});

router.patch('/users/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { isActive } = req.body || {};
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }
  if (id === req.user.id && isActive === false) {
    return res.status(400).json({ error: 'Administrators cannot deactivate their own active session account.' });
  }

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const nextActive = typeof isActive === 'boolean' ? (isActive ? 1 : 0) : existing.is_active ? 0 : 1;
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(nextActive, id);

  const updated = db.prepare('SELECT id, full_name, email, role, is_active, created_at FROM users WHERE id = ?').get(id);
  res.json({
    user: {
      id: updated.id,
      fullName: updated.full_name,
      email: updated.email,
      role: updated.role,
      isActive: Boolean(updated.is_active),
      createdAt: updated.created_at,
    },
  });
});

router.delete('/articles/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid record ID.' });
  }
  const existing = db.prepare('SELECT id FROM articles WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Record not found.' });
  }
  db.prepare('DELETE FROM articles WHERE id = ?').run(id);
  res.json({ ok: true });
});

router.post('/settings/gemini-key', (req, res) => {
  const { apiKey } = req.body || {};
  const clean = typeof apiKey === 'string' ? apiKey.trim() : '';
  setSetting('gemini_api_key', clean);
  res.json({ geminiConfigured: Boolean(getActiveGeminiKey()) });
});

export default router;
