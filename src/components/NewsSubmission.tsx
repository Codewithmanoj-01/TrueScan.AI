import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, RotateCcw, AlertCircle, FileSearch } from 'lucide-react';
import { ARTICLE_CATEGORIES, type NewsRecord, type SampleArticle } from '../types';
import { GeminiAnalysisService, validateOptionalSourceInput } from '../services/GeminiAnalysisService';

interface NewsSubmissionProps {
  samples: SampleArticle[];
  prefillSample: SampleArticle | null;
  onClearPrefill: () => void;
  onAnalysisComplete: (record: NewsRecord) => void;
}

const MAX_TITLE = 200;
const MAX_CONTENT = 4000;

export function NewsSubmission({
  samples,
  prefillSample,
  onClearPrefill,
  onAnalysisComplete,
}: NewsSubmissionProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [source, setSource] = useState('');
  const [category, setCategory] = useState<string>('General');

  const [titleError, setTitleError] = useState<string | null>(null);
  const [contentError, setContentError] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (prefillSample) {
      setTitle(prefillSample.title);
      setContent(prefillSample.content);
      setSource(prefillSample.source);
      setCategory(prefillSample.category);
      setTitleError(null);
      setContentError(null);
      setSourceError(null);
      setSubmitError(null);
      onClearPrefill();
    }
  }, [prefillSample, onClearPrefill]);

  const loadSample = (sample: SampleArticle) => {
    setTitle(sample.title);
    setContent(sample.content);
    setSource(sample.source);
    setCategory(sample.category);
    setTitleError(null);
    setContentError(null);
    setSourceError(null);
    setSubmitError(null);
  };

  const handleReset = () => {
    setTitle('');
    setContent('');
    setSource('');
    setCategory('General');
    setTitleError(null);
    setContentError(null);
    setSourceError(null);
    setSubmitError(null);
  };

  const validate = (): boolean => {
    let valid = true;
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      setTitleError('News Title / Headline is required and cannot be blank or whitespace only.');
      valid = false;
    } else if (trimmedTitle.length > MAX_TITLE) {
      setTitleError(`Headline cannot exceed ${MAX_TITLE} characters.`);
      valid = false;
    } else {
      setTitleError(null);
    }

    if (!trimmedContent) {
      setContentError('News Content is required and cannot be blank or whitespace only.');
      valid = false;
    } else if (trimmedContent.length > MAX_CONTENT) {
      setContentError(`News Content cannot exceed ${MAX_CONTENT} characters.`);
      valid = false;
    } else {
      setContentError(null);
    }

    const srcErr = validateOptionalSourceInput(source);
    setSourceError(srcErr);
    if (srcErr) valid = false;

    return valid;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setAnalyzing(true);
    try {
      const record = await GeminiAnalysisService.analyze({
        title: title.trim(),
        content: content.trim(),
        source: source.trim(),
        category,
      });
      onAnalysisComplete(record);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to analyze article at this time.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div>
      <p className="vp-site-sub">From TrueScan.AI, the automated editorial verification index</p>
      <h1 className="vp-h1">Submit News Article for AI Verification</h1>
      <p className="vp-hatnote">
        Enter a news headline and body text below to generate a three-tier credibility dossier
        (Likely Real, Likely Fake, or Suspicious) with linguistic and attribution indicators.
      </p>

      <div className="vp-sample-bar">
        <span style={{ fontSize: '0.84rem', fontWeight: 600, marginRight: 4 }}>
          Load Sample Article:
        </span>
        {samples.map((sample) => (
          <button
            key={sample.id}
            type="button"
            className="vp-btn vp-btn-sm"
            onClick={() => loadSample(sample)}
            disabled={analyzing}
          >
            <FileSearch size={13} />
            <span>{sample.label}</span>
          </button>
        ))}
      </div>

      {submitError && (
        <div className="vp-notice error" role="alert">
          <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="vp-panel" noValidate>
        <div className="vp-field">
          <div className="vp-label-row">
            <label htmlFor="news-title" className="vp-label">
              News Title / Headline <span style={{ color: '#b32424' }}>*</span>
            </label>
            <span
              className={`vp-char-counter ${title.length > MAX_TITLE - 20 ? 'near-limit' : ''}`}
            >
              {title.length} / {MAX_TITLE} characters
            </span>
          </div>
          <input
            id="news-title"
            type="text"
            className={`vp-input ${titleError ? 'vp-input-error' : ''}`}
            maxLength={MAX_TITLE}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError(null);
            }}
            placeholder="Enter the exact headline of the article or post..."
          />
          {titleError && <div className="vp-field-error">{titleError}</div>}
        </div>

        <div className="vp-field">
          <div className="vp-label-row">
            <label htmlFor="news-content" className="vp-label">
              News Content <span style={{ color: '#b32424' }}>*</span>
            </label>
            <span
              className={`vp-char-counter ${
                content.length > MAX_CONTENT - 250 ? 'near-limit' : ''
              }`}
            >
              {content.length} / {MAX_CONTENT} characters
            </span>
          </div>
          <textarea
            id="news-content"
            rows={9}
            className={`vp-textarea ${contentError ? 'vp-input-error' : ''}`}
            maxLength={MAX_CONTENT}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (contentError) setContentError(null);
            }}
            placeholder="Paste the full news body text, claims, quotes, and reporting details..."
          />
          {contentError && <div className="vp-field-error">{contentError}</div>}
        </div>

        <div className="vp-form-grid">
          <div className="vp-field">
            <label htmlFor="news-source" className="vp-label">
              Source URL or Publisher Name <span style={{ color: 'var(--vp-text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              id="news-source"
              type="text"
              className={`vp-input ${sourceError ? 'vp-input-error' : ''}`}
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                if (sourceError) setSourceError(null);
              }}
              placeholder="e.g. https://apnews.com/... or Reuters"
            />
            {sourceError && <div className="vp-field-error">{sourceError}</div>}
          </div>

          <div className="vp-field">
            <label htmlFor="news-category" className="vp-label">
              Category <span style={{ color: 'var(--vp-text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <select
              id="news-category"
              className="vp-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {ARTICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="submit" className="vp-btn vp-btn-primary" disabled={analyzing}>
            <Sparkles size={15} />
            <span>{analyzing ? 'Running AI Verification Analysis...' : 'Analyze News Article'}</span>
          </button>
          <button type="button" className="vp-btn" onClick={handleReset} disabled={analyzing}>
            <RotateCcw size={14} />
            <span>Clear Form</span>
          </button>
        </div>
      </form>

      <div className="vp-notice">
        <div>
          <strong>How Verification Works:</strong> TrueScan.AI preprocesses your submitted text
          (tokenization, stopword normalization, tone extraction) and evaluates linguistic patterns,
          source attribution, and plausibility signals via the Gemini AI analysis pipeline.
        </div>
      </div>
    </div>
  );
}
