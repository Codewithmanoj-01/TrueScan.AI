import { ClassificationBadge } from './ClassificationBadge';
import { isSafeHttpUrl } from '../services/GeminiAnalysisService';
import type { NewsRecord } from '../types';

interface ResultInfoboxProps {
  record: NewsRecord;
}

export function ResultInfobox({ record }: ResultInfoboxProps) {
  const formattedDate = new Date(record.createdAt).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const isUrl = isSafeHttpUrl(record.source || '');

  return (
    <aside className="vp-infobox" aria-label="Verification Infobox">
      <div className="vp-infobox-header">Verification Infobox</div>
      <div className="vp-infobox-verdict-cell">
        <ClassificationBadge classification={record.classification} large />
        <div style={{ marginTop: 6, fontSize: '0.82rem', color: 'var(--vp-text-muted)' }}>
          Primary Confidence: <strong>{record.confidenceScore}%</strong>
        </div>
      </div>

      <table>
        <tbody>
          <tr>
            <th>Record ID</th>
            <td>
              <code>{record.recordCode}</code>
            </td>
          </tr>
          <tr>
            <th>Verdict</th>
            <td>{record.classification}</td>
          </tr>
          <tr>
            <th>Confidence Score</th>
            <td>{record.confidenceScore}%</td>
          </tr>
          <tr>
            <th>Model Used</th>
            <td>{record.modelUsed}</td>
          </tr>
          <tr>
            <th>Category</th>
            <td>{record.category}</td>
          </tr>
          <tr>
            <th>Source</th>
            <td>
              {record.source ? (
                isUrl ? (
                  <a href={record.source} target="_blank" rel="noopener noreferrer">
                    {record.source}
                  </a>
                ) : (
                  record.source
                )
              ) : (
                <span style={{ color: 'var(--vp-text-muted)', fontStyle: 'italic' }}>
                  Not provided
                </span>
              )}
            </td>
          </tr>
          <tr>
            <th>Submitted By</th>
            <td>{record.submittedByName}</td>
          </tr>
          <tr>
            <th>Date / Time</th>
            <td>{formattedDate}</td>
          </tr>
        </tbody>
      </table>
    </aside>
  );
}
