import { useEffect, useState, useCallback } from 'react';
import { Eye, RotateCcw, Search } from 'lucide-react';
import { articlesApi } from '../services/api';
import { ClassificationBadge } from './ClassificationBadge';
import { ARTICLE_CATEGORIES, type HistoryFilters, type NewsRecord } from '../types';

interface DetectionHistoryProps {
  initialSearchQuery?: string;
  onViewArticle: (record: NewsRecord) => void;
}

const DEFAULT_FILTERS: HistoryFilters = {
  q: '',
  category: 'All',
  classification: 'All',
  dateFrom: '',
  dateTo: '',
};

export function DetectionHistory({
  initialSearchQuery = '',
  onViewArticle,
}: DetectionHistoryProps) {
  const [filters, setFilters] = useState<HistoryFilters>({
    ...DEFAULT_FILTERS,
    q: initialSearchQuery,
  });
  const [articles, setArticles] = useState<NewsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFilters((prev) => ({ ...prev, q: initialSearchQuery }));
  }, [initialSearchQuery]);

  const fetchHistory = useCallback(async (activeFilters: HistoryFilters) => {
    setLoading(true);
    setError(null);
    try {
      const res = await articlesApi.list(activeFilters);
      setArticles(res.articles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load detection history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory(filters);
  }, [filters, fetchHistory]);

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div>
      <p className="vp-site-sub">From TrueScan.AI — Verification Archive &amp; Audit Log</p>
      <h1 className="vp-h1">Detection History</h1>
      <p className="vp-hatnote">
        Browse, search, and filter all previously analyzed news articles. Click &ldquo;View&rdquo;
        on any row to inspect its complete Wikipedia-style verification dossier.
      </p>

      <div className="vp-filter-bar">
        <div>
          <label htmlFor="hist-search" className="vp-label" style={{ display: 'block', marginBottom: 4 }}>
            Keyword / Title / Source
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="hist-search"
              type="text"
              className="vp-input"
              placeholder="Search headline, source, or ID..."
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <label htmlFor="hist-category" className="vp-label" style={{ display: 'block', marginBottom: 4 }}>
            Category
          </label>
          <select
            id="hist-category"
            className="vp-select"
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
          >
            <option value="All">All Categories</option>
            {ARTICLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="hist-class" className="vp-label" style={{ display: 'block', marginBottom: 4 }}>
            Result
          </label>
          <select
            id="hist-class"
            className="vp-select"
            value={filters.classification}
            onChange={(e) => setFilters((f) => ({ ...f, classification: e.target.value }))}
          >
            <option value="All">All Results</option>
            <option value="Likely Real">Likely Real</option>
            <option value="Likely Fake">Likely Fake</option>
            <option value="Suspicious">Suspicious</option>
          </select>
        </div>

        <div>
          <label htmlFor="hist-from" className="vp-label" style={{ display: 'block', marginBottom: 4 }}>
            From Date
          </label>
          <input
            id="hist-from"
            type="date"
            className="vp-input"
            value={filters.dateFrom}
            onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
          />
        </div>

        <div>
          <label htmlFor="hist-to" className="vp-label" style={{ display: 'block', marginBottom: 4 }}>
            To Date
          </label>
          <input
            id="hist-to"
            type="date"
            className="vp-input"
            value={filters.dateTo}
            onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
          />
        </div>

        <div>
          <button type="button" className="vp-btn" onClick={handleReset} title="Reset all filters">
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {error && <div className="vp-notice error">{error}</div>}

      <div style={{ fontSize: '0.84rem', color: 'var(--vp-text-muted)', marginBottom: 8 }}>
        {loading ? (
          'Loading archive records...'
        ) : (
          <>
            Showing <strong>{articles.length}</strong> verification{' '}
            {articles.length === 1 ? 'record' : 'records'}.
          </>
        )}
      </div>

      <div className="vp-table-wrap">
        <table className="wikitable">
          <thead>
            <tr>
              <th style={{ width: 52 }}>No.</th>
              <th>News Title</th>
              <th style={{ width: 110 }}>Category</th>
              <th style={{ width: 135 }}>Submission Date</th>
              <th style={{ width: 130 }}>Result Badge</th>
              <th style={{ width: 105 }}>Confidence %</th>
              <th style={{ width: 85 }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {!loading && articles.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--vp-text-muted)' }}>
                  <Search size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  No detection records match the current search or filter criteria.
                </td>
              </tr>
            ) : (
              articles.map((item, idx) => (
                <tr key={item.id}>
                  <td>{idx + 1}</td>
                  <td>
                    <button
                      type="button"
                      className="vp-link-btn"
                      style={{ textAlign: 'left', fontWeight: 500 }}
                      onClick={() => onViewArticle(item)}
                    >
                      {item.title}
                    </button>
                    <div style={{ fontSize: '0.76rem', color: 'var(--vp-text-muted)', marginTop: 2 }}>
                      <code>{item.recordCode}</code>
                      {item.source ? ` • ${item.source}` : ''}
                    </div>
                  </td>
                  <td>{item.category}</td>
                  <td>
                    {new Date(item.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: '2-digit',
                    })}
                  </td>
                  <td>
                    <ClassificationBadge classification={item.classification} />
                  </td>
                  <td>
                    <strong>{item.confidenceScore}%</strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="vp-btn vp-btn-sm"
                      onClick={() => onViewArticle(item)}
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
