import { FlaskConical, ArrowRight } from 'lucide-react';
import { ClassificationBadge } from './ClassificationBadge';
import type { SampleArticle } from '../types';

interface SampleArticlesProps {
  samples: SampleArticle[];
  onLoadSampleIntoAnalyzer: (sample: SampleArticle) => void;
}

export function SampleArticles({ samples, onLoadSampleIntoAnalyzer }: SampleArticlesProps) {
  return (
    <div>
      <p className="vp-site-sub">From TrueScan.AI — Evaluation Reference Corpus</p>
      <h1 className="vp-h1">Sample Articles for Testing</h1>
      <p className="vp-hatnote">
        Select any curated benchmark article below to pre-fill the News Submission form and test
        TrueScan.AI&apos;s classification pipeline across all three verdict tiers.
      </p>

      {samples.map((sample) => (
        <section key={sample.id} className="vp-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginBottom: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ClassificationBadge classification={sample.expectedTier} />
              <span style={{ fontSize: '0.82rem', color: 'var(--vp-text-muted)' }}>
                Category: <strong>{sample.category}</strong>
              </span>
            </div>
            <button
              type="button"
              className="vp-btn vp-btn-sm vp-btn-primary"
              onClick={() => onLoadSampleIntoAnalyzer(sample)}
            >
              <FlaskConical size={13} />
              <span>Load in Analyzer</span>
              <ArrowRight size={13} />
            </button>
          </div>

          <h2 className="vp-h2" style={{ marginTop: 6 }}>
            {sample.title}
          </h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--vp-text-muted)', marginTop: 0 }}>
            <strong>Source:</strong> {sample.source}
          </p>
          <p style={{ marginBottom: 0 }}>{sample.content}</p>
        </section>
      ))}
    </div>
  );
}
