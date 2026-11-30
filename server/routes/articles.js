import express from 'express';
import { db, nextRecordCode } from '../db.js';
import { attachOptionalUser, requireAuth } from '../middleware/auth.js';
import { analyzeNewsArticle } from '../services/GeminiAnalysisService.js';
import { SAMPLE_ARTICLES } from '../seed.js';

const router = express.Router();

const ALLOWED_CATEGORIES = [
  'General',
  'Politics',
  'Technology',
  'Health',
  'Education',
  'Entertainment',
  'Business',
  'Science',
];

function formatArticle(row) {
  if (!row) return null;
  let indicators = [];
  let preprocessing = { wordCount: 0, cleanedTokenCount: 0, uniqueTokenCount: 0, detectedTone: 'Neutral' };
  let citations = [];
  let webSearchQueries = [];
  try {
    indicators = JSON.parse(row.indicators_json);
  } catch {
    indicators = [];
  }
  try {
    preprocessing = JSON.parse(row.preprocessing_json);
  } catch {
    // keep default
  }
  try {
    citations = JSON.parse(row.citations_json || '[]');
  } catch {
    citations = [];
  }
  try {
    webSearchQueries = JSON.parse(row.search_queries_json || '[]');
  } catch {
    webSearchQueries = [];
  }

  return {
    id: row.id,
    recordCode: row.record_code,
    userId: row.user_id,
    submittedByName: row.submitted_by_name,
    title: row.title,
    content: row.content,
    source: row.source || '',
    category: row.category,
    classification: row.classification,
    confidenceScore: row.confidence_score,
    breakdown: {
      likelyReal: row.real_pct,
      likelyFake: row.fake_pct,
      suspicious: row.suspicious_pct,
    },
    indicators,
    preprocessing,
    citations,
    webSearchQueries,
    summaryVerdict: row.summary_verdict,
    modelUsed: row.model_used,
    createdAt: row.created_at,
  };
}

router.get('/samples', (_req, res) => {
  res.json({ samples: SAMPLE_ARTICLES });
});

router.get('/', (req, res) => {
  const { q, category, classification, dateFrom, dateTo } = req.query;

  const clauses = [];
  const params = [];

  if (typeof q === 'string' && q.trim()) {
    const like = `%${q.trim()}%`;
    clauses.push('(title LIKE ? OR content LIKE ? OR source LIKE ? OR record_code LIKE ?)');
    params.push(like, like, like, like);
  }

  if (typeof category === 'string' && category.trim() && category !== 'All') {
    clauses.push('category = ?');
    params.push(category.trim());
  }

  if (typeof classification === 'string' && classification.trim() && classification !== 'All') {
    clauses.push('classification = ?');
    params.push(classification.trim());
  }

  if (typeof dateFrom === 'string' && dateFrom.trim()) {
    clauses.push('substr(created_at, 1, 10) >= ?');
    params.push(dateFrom.trim());
  }

  if (typeof dateTo === 'string' && dateTo.trim()) {
    clauses.push('substr(created_at, 1, 10) <= ?');
    params.push(dateTo.trim());
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM articles ${where} ORDER BY datetime(created_at) DESC, id DESC`)
    .all(...params);

  res.json({ articles: rows.map(formatArticle) });
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid article ID.' });
  }
  const row = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
  if (!row) {
    return res.status(404).json({ error: 'Verification dossier not found.' });
  }
  res.json({ article: formatArticle(row) });
});

function validateSourceInput(rawSource) {
  const clean = typeof rawSource === 'string' ? rawSource.trim().slice(0, 300) : '';
  if (!clean) return { valid: true, value: '' };

  // If the value includes a URL scheme or protocol-relative prefix, enforce http: or https: only
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(clean) || clean.startsWith('//')) {
    try {
      const parsed = new URL(clean);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return {
          valid: false,
          error: 'Source URL must use an http:// or https:// scheme.',
        };
      }
      return { valid: true, value: parsed.href };
    } catch {
      return {
        valid: false,
        error: 'Invalid Source URL format. Use a full http(s):// URL or a publisher name.',
      };
    }
  }

  return { valid: true, value: clean };
}

router.post('/analyze', attachOptionalUser, async (req, res) => {
  const { title, content, source, category } = req.body || {};

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanContent = typeof content === 'string' ? content.trim() : '';
  const sourceCheck = validateSourceInput(source);
  if (!sourceCheck.valid) {
    return res.status(400).json({ error: sourceCheck.error });
  }
  const cleanSource = sourceCheck.value;
  const resolvedCategory =
    typeof category === 'string' && ALLOWED_CATEGORIES.includes(category.trim())
      ? category.trim()
      : 'General';

  if (!cleanTitle) {
    return res.status(400).json({ error: 'News Title / Headline cannot be empty.' });
  }
  if (cleanTitle.length > 200) {
    return res.status(400).json({ error: 'News Title / Headline must be 200 characters or fewer.' });
  }
  if (!cleanContent) {
    return res.status(400).json({ error: 'News Content cannot be empty.' });
  }
  if (cleanContent.length > 4000) {
    return res.status(400).json({ error: 'News Content must be 4000 characters or fewer.' });
  }

  try {
    const analysis = await analyzeNewsArticle({
      title: cleanTitle,
      content: cleanContent,
      source: cleanSource,
      category: resolvedCategory,
    });

    const recordCode = nextRecordCode();
    const createdAt = new Date().toISOString();
    const submittedByName = req.user ? req.user.full_name : 'Guest Contributor';
    const userId = req.user ? req.user.id : null;

    const result = db
      .prepare(
        `INSERT INTO articles (
          record_code, user_id, submitted_by_name, title, content, source, category,
          classification, confidence_score, real_pct, fake_pct, suspicious_pct,
          indicators_json, preprocessing_json, citations_json, search_queries_json,
          summary_verdict, model_used, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        recordCode,
        userId,
        submittedByName,
        cleanTitle,
        cleanContent,
        cleanSource,
        resolvedCategory,
        analysis.classification,
        analysis.confidenceScore,
        analysis.breakdown.likelyReal,
        analysis.breakdown.likelyFake,
        analysis.breakdown.suspicious,
        JSON.stringify(analysis.indicators),
        JSON.stringify(analysis.preprocessing),
        JSON.stringify(analysis.citations || []),
        JSON.stringify(analysis.webSearchQueries || []),
        analysis.summaryVerdict,
        analysis.modelUsed,
        createdAt
      );

    const saved = db.prepare('SELECT * FROM articles WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ article: formatArticle(saved) });
  } catch (err) {
    console.error('Analysis error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({ error: 'Failed to complete AI analysis. Please try again.' });
  }
});

router.delete('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
  if (!row) {
    return res.status(404).json({ error: 'Record not found.' });
  }
  if (req.user.role !== 'admin' && row.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Not authorized to delete this record.' });
  }
  db.prepare('DELETE FROM articles WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
