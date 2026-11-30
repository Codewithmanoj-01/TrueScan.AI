import { ClassificationBadge } from './ClassificationBadge';

interface VerificationGuidelinesProps {
  onGoSubmit: () => void;
}

export function VerificationGuidelines({ onGoSubmit }: VerificationGuidelinesProps) {
  return (
    <article>
      <p className="vp-site-sub">From TrueScan.AI — Editorial Methodology &amp; Verification Standards</p>
      <h1 className="vp-h1">Verification Guidelines (How It Works)</h1>
      <p className="vp-hatnote">
        This reference article outlines TrueScan.AI&apos;s automated text preprocessing, three-tier
        classification taxonomy, and human verification best practices.
      </p>

      <h2 className="vp-h2">1. Automated Analysis Pipeline</h2>
      <p>
        Every news submission undergoes a multi-stage inspection before receiving an editorial
        classification dossier:
      </p>
      <ol style={{ paddingLeft: 20 }}>
        <li style={{ marginBottom: 6 }}>
          <strong>Input Validation &amp; Normalization:</strong> Headlines (up to 200 characters) and
          article bodies (up to 4,000 characters) are validated for non-empty content and normalized
          for tokenization.
        </li>
        <li style={{ marginBottom: 6 }}>
          <strong>Text Preprocessing:</strong> Stopwords, URLs, and punctuation are filtered to
          compute total word count, cleaned lexical token count, and vocabulary diversity.
        </li>
        <li style={{ marginBottom: 6 }}>
          <strong>AI Credibility Evaluation:</strong> The Gemini AI analysis service evaluates
          headline framing, primary source attribution, statistical specificity, sensationalism, and
          plausibility to produce a structured JSON assessment.
        </li>
      </ol>

      <h2 className="vp-h2">2. Three-Tier Classification Taxonomy</h2>
      <table className="wikitable" style={{ marginTop: 10 }}>
        <thead>
          <tr>
            <th style={{ width: 160 }}>Classification</th>
            <th>Editorial Criteria &amp; Textual Characteristics</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <ClassificationBadge classification="Likely Real" />
            </td>
            <td>
              Neutral or objective journalistic tone, verifiable institutional or named-speaker
              attribution, concrete figures, and absence of manipulative urgency or conspiracy
              framing.
            </td>
          </tr>
          <tr>
            <td>
              <ClassificationBadge classification="Suspicious" />
            </td>
            <td>
              Mixed credibility cues, anonymous or unverified social media citations, speculative
              hedging, missing publisher provenance, or insufficient context to confirm accuracy.
            </td>
          </tr>
          <tr>
            <td>
              <ClassificationBadge classification="Likely Fake" />
            </td>
            <td>
              Heavy sensationalism, clickbait or all-caps alarmist phrasing, implausible scientific
              or factual claims, absence of primary attribution, or explicit viral sharing
              imperatives.
            </td>
          </tr>
        </tbody>
      </table>

      <h2 className="vp-h2">3. Ethical AI Disclaimer &amp; Primary Source Verification</h2>
      <div className="vp-notice warning">
        <div>
          <strong>Automated AI Preliminary Assessment</strong> — Automated classification reflects
          textual characteristics and does not constitute absolute factual proof. Readers and
          journalists should corroborate critical claims against independent primary documents,
          official registries, and multiple reputable newsrooms.
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <button type="button" className="vp-btn vp-btn-primary" onClick={onGoSubmit}>
          Return to News Submission Form
        </button>
      </div>
    </article>
  );
}
