import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Trash2, Eye, KeyRound, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { adminApi, articlesApi } from '../services/api';
import { ClassificationBadge } from './ClassificationBadge';
import type { AdminStats, NewsRecord, User } from '../types';

interface AdminDashboardProps {
  currentUser: User;
  onViewArticle: (record: NewsRecord) => void;
}

function ClassificationDonutChart({ stats }: { stats: AdminStats }) {
  const total = stats.totalArticles || 1;
  const realFrac = stats.breakdown.likelyReal.count / total;
  const fakeFrac = stats.breakdown.likelyFake.count / total;
  const suspFrac = stats.breakdown.suspicious.count / total;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const realLen = realFrac * circumference;
  const fakeLen = fakeFrac * circumference;
  const suspLen = suspFrac * circumference;

  const realOffset = 0;
  const fakeOffset = -realLen;
  const suspOffset = -(realLen + fakeLen);

  return (
    <div className="vp-panel">
      <h3 className="vp-h3" style={{ marginTop: 0 }}>
        Classification Distribution
      </h3>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap', marginTop: 12 }}>
        <svg width="150" height="150" viewBox="0 0 150 150" aria-label="Classification breakdown chart">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#EAECF0"
            strokeWidth="22"
          />
          {stats.totalArticles > 0 && (
            <g transform="rotate(-90 75 75)">
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#14866D"
                strokeWidth="22"
                strokeDasharray={`${realLen} ${circumference}`}
                strokeDashoffset={realOffset}
              />
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#D33333"
                strokeWidth="22"
                strokeDasharray={`${fakeLen} ${circumference}`}
                strokeDashoffset={fakeOffset}
              />
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#E09A00"
                strokeWidth="22"
                strokeDasharray={`${suspLen} ${circumference}`}
                strokeDashoffset={suspOffset}
              />
            </g>
          )}
          <text
            x="75"
            y="72"
            textAnchor="middle"
            fontSize="20"
            fontWeight="700"
            fill="#202122"
            fontFamily="Georgia, serif"
          >
            {stats.totalArticles}
          </text>
          <text x="75" y="90" textAnchor="middle" fontSize="11" fill="#54595D">
            Analyzed
          </text>
        </svg>

        <div style={{ flex: 1, minWidth: 160, fontSize: '0.86rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span>
              <span
                style={{
                  display: 'inline-block',
                  width: 10,
                  height: 10,
                  background: '#14866D',
                  marginRight: 8,
                }}
              />
              Likely Real
            </span>
            <strong>
              {stats.breakdown.likelyReal.count} ({stats.breakdown.likelyReal.pct}%)
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span>
              <span
                style={{
                  display: 'inline-block',
                  width: 10,
                  height: 10,
                  background: '#D33333',
                  marginRight: 8,
                }}
              />
              Likely Fake
            </span>
            <strong>
              {stats.breakdown.likelyFake.count} ({stats.breakdown.likelyFake.pct}%)
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>
              <span
                style={{
                  display: 'inline-block',
                  width: 10,
                  height: 10,
                  background: '#E09A00',
                  marginRight: 8,
                }}
              />
              Suspicious
            </span>
            <strong>
              {stats.breakdown.suspicious.count} ({stats.breakdown.suspicious.pct}%)
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryBarChart({ stats }: { stats: AdminStats }) {
  const maxCount = Math.max(1, ...stats.categoryDistribution.map((c) => c.count));

  return (
    <div className="vp-panel">
      <h3 className="vp-h3" style={{ marginTop: 0 }}>
        Category Distribution
      </h3>
      {stats.categoryDistribution.length === 0 ? (
        <p style={{ color: 'var(--vp-text-muted)', fontSize: '0.86rem' }}>
          No articles recorded yet.
        </p>
      ) : (
        <div style={{ marginTop: 12 }}>
          {stats.categoryDistribution.map((item) => (
            <div key={item.category} style={{ marginBottom: 9 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 3 }}>
                <span>{item.category}</span>
                <span>
                  <strong>{item.count}</strong> ({item.pct}%)
                </span>
              </div>
              <div className="vp-meter-track" style={{ height: 10 }}>
                <div
                  style={{
                    height: '100%',
                    width: `${(item.count / maxCount) * 100}%`,
                    background: '#3366CC',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminDashboard({ currentUser, onViewArticle }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [articles, setArticles] = useState<NewsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [savingKey, setSavingKey] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, articlesRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers(),
        articlesApi.list(),
      ]);
      setStats(statsRes);
      setUsers(usersRes.users);
      setArticles(articlesRes.articles);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load administrator data.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleUser = async (user: User) => {
    setMessage(null);
    try {
      const res = await adminApi.setUserStatus(user.id, !user.isActive);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isActive: res.user.isActive } : u))
      );
      setMessage({
        type: 'success',
        text: `Account "${user.fullName}" is now ${res.user.isActive ? 'Active' : 'Inactive'}.`,
      });
      const updatedStats = await adminApi.getStats();
      setStats(updatedStats);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update user status.',
      });
    }
  };

  const handleDeleteArticle = async (record: NewsRecord) => {
    setMessage(null);
    try {
      await adminApi.deleteArticle(record.id);
      setArticles((prev) => prev.filter((a) => a.id !== record.id));
      const updatedStats = await adminApi.getStats();
      setStats(updatedStats);
      setMessage({
        type: 'success',
        text: `Deleted verification record ${record.recordCode}.`,
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not delete record.',
      });
    }
  };

  const handleSaveGeminiKey = async (e: FormEvent) => {
    e.preventDefault();
    setSavingKey(true);
    setMessage(null);
    try {
      const res = await adminApi.setGeminiKey(apiKeyInput);
      setStats((prev) => (prev ? { ...prev, geminiConfigured: res.geminiConfigured } : prev));
      setApiKeyInput('');
      setMessage({
        type: 'success',
        text: res.geminiConfigured
          ? 'Gemini API key updated. Live Gemini 2.5 Flash analysis is active.'
          : 'Runtime Gemini API key cleared.',
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update Gemini API key.',
      });
    } finally {
      setSavingKey(false);
    }
  };

  return (
    <div>
      <p className="vp-site-sub">From TrueScan.AI — Restricted Administrative Oversight</p>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h1 className="vp-h1" style={{ flex: 1 }}>
          Administrator Portal
        </h1>
        <button type="button" className="vp-btn vp-btn-sm" onClick={loadAll} disabled={loading}>
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      {message && (
        <div className={`vp-notice ${message.type}`}>
          {message.type === 'success' ? (
            <CheckCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          ) : (
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {stats && (
        <>
          <div className="vp-stats-grid">
            <div className="vp-stat-card">
              <div className="vp-stat-label">Total Users</div>
              <div className="vp-stat-value">{stats.totalUsers}</div>
              <div className="vp-stat-sub">{stats.activeUsers} active accounts</div>
            </div>
            <div className="vp-stat-card">
              <div className="vp-stat-label">Total News Analyzed</div>
              <div className="vp-stat-value">{stats.totalArticles}</div>
              <div className="vp-stat-sub">Persisted dossiers</div>
            </div>
            <div className="vp-stat-card" style={{ borderTop: '3px solid #14866D' }}>
              <div className="vp-stat-label">Likely Real</div>
              <div className="vp-stat-value">{stats.breakdown.likelyReal.count}</div>
              <div className="vp-stat-sub">{stats.breakdown.likelyReal.pct}% of total</div>
            </div>
            <div className="vp-stat-card" style={{ borderTop: '3px solid #D33333' }}>
              <div className="vp-stat-label">Likely Fake</div>
              <div className="vp-stat-value">{stats.breakdown.likelyFake.count}</div>
              <div className="vp-stat-sub">{stats.breakdown.likelyFake.pct}% of total</div>
            </div>
            <div className="vp-stat-card" style={{ borderTop: '3px solid #E09A00' }}>
              <div className="vp-stat-label">Suspicious</div>
              <div className="vp-stat-value">{stats.breakdown.suspicious.count}</div>
              <div className="vp-stat-sub">{stats.breakdown.suspicious.pct}% of total</div>
            </div>
          </div>

          <div className="vp-charts-grid">
            <ClassificationDonutChart stats={stats} />
            <CategoryBarChart stats={stats} />
          </div>

          <section className="vp-panel" style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 className="vp-h3" style={{ margin: 0 }}>
                  <KeyRound size={15} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                  Gemini API Engine Status:{' '}
                  <span style={{ color: stats.geminiConfigured ? '#14866D' : '#945600' }}>
                    {stats.geminiConfigured
                      ? 'Configured (Gemini 2.5 Flash + Google Search Grounding Active)'
                      : 'Not Configured (Heuristic Fallback Active)'}
                  </span>
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--vp-text-muted)', marginTop: 3 }}>
                  Optionally set a runtime Gemini API key here (or configure <code>GEMINI_API_KEY</code> in{' '}
                  <code>.env</code>).
                </div>
              </div>
              <form onSubmit={handleSaveGeminiKey} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="password"
                  className="vp-input"
                  style={{ width: 240 }}
                  placeholder="Paste Gemini API key (optional)"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                />
                <button type="submit" className="vp-btn vp-btn-sm vp-btn-primary" disabled={savingKey}>
                  {savingKey ? 'Saving...' : 'Save Key'}
                </button>
              </form>
            </div>
          </section>
        </>
      )}

      <h2 className="vp-h2">User Accounts Management</h2>
      <div className="vp-table-wrap" style={{ marginBottom: 26 }}>
        <table className="wikitable">
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Submissions</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentUser.id;
              return (
                <tr key={u.id}>
                  <td>
                    <strong>{u.fullName}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`vp-role-chip ${u.role}`}>{u.role}</span>
                  </td>
                  <td>{u.submissionCount ?? 0}</td>
                  <td>
                    <span
                      className={`vp-badge ${u.isActive ? 'real' : 'fake'}`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="vp-btn vp-btn-sm"
                      disabled={isSelf}
                      title={isSelf ? 'Cannot deactivate your own active admin session' : ''}
                      onClick={() => handleToggleUser(u)}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="vp-h2">News &amp; Detection Records Management</h2>
      <div className="vp-table-wrap">
        <table className="wikitable">
          <thead>
            <tr>
              <th>Record ID</th>
              <th>News Title</th>
              <th>Category</th>
              <th>Submitted By</th>
              <th>Verdict</th>
              <th>Confidence</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((item) => (
              <tr key={item.id}>
                <td>
                  <code>{item.recordCode}</code>
                </td>
                <td>{item.title}</td>
                <td>{item.category}</td>
                <td>{item.submittedByName}</td>
                <td>
                  <ClassificationBadge classification={item.classification} />
                </td>
                <td>{item.confidenceScore}%</td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="vp-btn vp-btn-sm"
                      onClick={() => onViewArticle(item)}
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      className="vp-btn vp-btn-sm vp-btn-danger"
                      onClick={() => handleDeleteArticle(item)}
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
