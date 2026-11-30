import { Info, PlusCircle, History, Download, Printer, ExternalLink, Globe } from 'lucide-react';
import { ResultInfobox } from './ResultInfobox';
import { GeminiAnalysisService, isSafeHttpUrl } from '../services/GeminiAnalysisService';
import type { NewsRecord } from '../types';

interface DetectionResultViewProps {
  record: NewsRecord;
  onAnalyzeAnother: () => void;
  onViewHistory: () => void;
}

export function DetectionResultView({
  record,
  onAnalyzeAnother,
  onViewHistory,
}: DetectionResultViewProps) {
  const citations = GeminiAnalysisService.getCitations(record);
  const queries = Array.isArray(record.webSearchQueries) ? record.webSearchQueries : [];

  return (
    <article className="vp-dossier-layout vp-clearfix">
      <p className="vp-site-sub">
        From TrueScan.AI — Editorial Verification Dossier ({record.recordCode})
      </p>
      <h1 className="vp-h1">{record.title}</h1>

      <ResultInfobox record={record} />

      <div className="vp-notice warning" role="note">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: '#945600' }} />
        <div>
          <strong>Automated AI Preliminary Assessment</strong> — This result indicates textual
          characteristics and does not constitute absolute proof. Always verify critical claims
          using reliable primary sources.
        </div>
      </div>

      <nav className="vp-toc" aria-label="Table of Contents">
        <div className="vp-toc-title">Contents</div>
        <ol>
          <li>
            <a href="#summary-verdict">Summary Verdict</a>
          </li>
          <li>
            <a href="#confidence-breakdown">Confidence Breakdown</a>
          </li>
          <li>
            <a href="#key-indicators">Key Indicators</a>
          </li>
          <li>
            <a href="#web-citations">Web Grounding &amp; Citations</a>
          </li>
          <li>
            <a href="#submitted-text">Submitted Text</a>
          </li>
        </ol>
      </nav>

      <section id="summary-verdict">
        <h2 className="vp-h2">1. Summary Verdict</h2>
        <p>{record.summaryVerdict}</p>
        <p style={{ fontSize: '0.88rem', color: 'var(--vp-text-muted)' }}>
          <strong>Text Preprocessing Summary:</strong> {record.preprocessing.wordCount} total words
          analyzed, {record.preprocessing.cleanedTokenCount} cleaned non-stopword tokens (
          {record.preprocessing.uniqueTokenCount} unique lexical roots). Detected editorial tone:{' '}
          <strong>{record.preprocessing.detectedTone}</strong>.
        </p>
      </section>

      <section id="confidence-breakdown">
        <h2 className="vp-h2">2. Confidence Breakdown</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--vp-text-muted)', marginBottom: 12 }}>
          Probability distribution across TrueScan.AI&apos;s three credibility classifications (totaling
          100%):
        </p>

        <div className="vp-meter-row">
          <div className="vp-meter-label">
            <span>
              <strong>Likely Real</strong>
            </span>
            <span>{record.breakdown.likelyReal}%</span>
          </div>
          <div className="vp-meter-track">
            <div
              className="vp-meter-fill real"
              style={{ width: `${record.breakdown.likelyReal}%` }}
            />
          </div>
        </div>

        <div className="vp-meter-row">
          <div className="vp-meter-label">
            <span>
              <strong>Likely Fake</strong>
            </span>
            <span>{record.breakdown.likelyFake}%</span>
          </div>
          <div className="vp-meter-track">
            <div
              className="vp-meter-fill fake"
              style={{ width: `${record.breakdown.likelyFake}%` }}
            />
          </div>
        </div>

        <div className="vp-meter-row">
          <div className="vp-meter-label">
            <span>
              <strong>Suspicious</strong>
            </span>
            <span>{record.breakdown.suspicious}%</span>
          </div>
          <div className="vp-meter-track">
            <div
              className="vp-meter-fill suspicious"
              style={{ width: `${record.breakdown.suspicious}%` }}
            />
          </div>
        </div>
      </section>

      <section id="key-indicators">
        <h2 className="vp-h2">3. Key Indicators</h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--vp-text-muted)' }}>
          Linguistic, structural, and source-credibility markers identified during automated review:
        </p>
        <ul style={{ paddingLeft: 20, marginTop: 8 }}>
          {record.indicators.map((indicator, index) => (
            <li key={index} style={{ marginBottom: 6 }}>
              {indicator}
            </li>
          ))}
        </ul>
      </section>

      <section id="web-citations">
        <h2 className="vp-h2">4. Web Grounding &amp; Citations</h2>
        {citations.length > 0 ? (
          <>
            <p style={{ fontSize: '0.88rem', color: 'var(--vp-text-muted)' }}>
              Real-time web references retrieved via Google Search grounding during Gemini
              verification:
            </p>
            <ol style={{ paddingLeft: 20, marginTop: 8 }}>
              {citations.map((citation, idx) => (
                <li key={citation.url + idx} style={{ marginBottom: 6 }}>
                  {isSafeHttpUrl(citation.url) ? (
                    <a
                      href={citation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      <span>{citation.title || citation.url}</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    <span>{citation.title || citation.url}</span>
                  )}
                  <div style={{ fontSize: '0.78rem', color: 'var(--vp-text-muted)' }}>
                    {citation.url}
                  </div>
                </li>
              ))}
            </ol>
            {queries.length > 0 && (
              <p style={{ fontSize: '0.8rem', color: 'var(--vp-text-muted)', marginTop: 8 }}>
                <strong>Search queries executed:</strong> {queries.join(' • ')}
              </p>
            )}
          </>
        ) : (
          <div className="vp-panel" style={{ padding: '10px 14px', fontSize: '0.86rem' }}>
            <Globe size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            No live Google Search grounding citations were attached to this dossier. Configure{' '}
            <code>GEMINI_API_KEY</code> to cross-check live news claims against real-time web
            sources.
          </div>
        )}
      </section>

      <section id="submitted-text">
        <h2 className="vp-h2">5. Submitted Text</h2>
        <div className="vp-submitted-body">{record.content}</div>
      </section>

      <div className="vp-actions-row">
        <button type="button" className="vp-btn vp-btn-primary" onClick={onAnalyzeAnother}>
          <PlusCircle size={15} />
          <span>Analyze Another Article</span>
        </button>
        <button type="button" className="vp-btn" onClick={onViewHistory}>
          <History size={15} />
          <span>View Detection History</span>
        </button>
        <button
          type="button"
          className="vp-btn"
          onClick={() => GeminiAnalysisService.downloadVerificationReport(record)}
        >
          <Download size={15} />
          <span>Download Verification Report</span>
        </button>
        <button type="button" className="vp-btn" onClick={() => window.print()}>
          <Printer size={15} />
          <span>Print Dossier</span>
        </button>
      </div>
    </article>
  );
}
