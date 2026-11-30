import { articlesApi } from './api';
import type { GroundingCitation, NewsRecord } from '../types';

export interface AnalyzeArticleInput {
  title: string;
  content: string;
  source?: string;
  category?: string;
}

export function isSafeHttpUrl(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateOptionalSourceInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith('//')) {
    if (!isSafeHttpUrl(trimmed)) {
      return 'Source URL must use an http:// or https:// scheme.';
    }
  }
  return null;
}

/**
 * Client-side interface to TrueScan.AI's Gemini verification backend.
 * When GEMINI_API_KEY is active on the server, analysis runs on Gemini 2.5 Flash
 * with Google Search grounding (`tools: [{ googleSearch: {} }]`) enabled and
 * returns verified web source citations alongside structured verdict scores.
 */
export const GeminiAnalysisService = {
  async analyze(input: AnalyzeArticleInput): Promise<NewsRecord> {
    const response = await articlesApi.analyze(input);
    return response.article;
  },

  getCitations(record: NewsRecord): GroundingCitation[] {
    return Array.isArray(record.citations) ? record.citations : [];
  },

  formatReportText(record: NewsRecord): string {
    const formattedDate = new Date(record.createdAt).toLocaleString();
    const citations = GeminiAnalysisService.getCitations(record);

    const lines = [
      '========================================================================',
      'TRUESCAN.AI — AI-BASED FAKE NEWS DETECTION SYSTEM',
      'EDITORIAL VERIFICATION DOSSIER',
      '========================================================================',
      '',
      `Record ID:          ${record.recordCode}`,
      `Verdict:            ${record.classification.toUpperCase()} (${record.confidenceScore}% confidence)`,
      `Category:           ${record.category}`,
      `Source:             ${record.source || 'Not specified'}`,
      `Model Used:         ${record.modelUsed}`,
      `Submitted By:       ${record.submittedByName}`,
      `Submission Time:    ${formattedDate}`,
      '',
      '------------------------------------------------------------------------',
      'HEADLINE',
      '------------------------------------------------------------------------',
      record.title,
      '',
      '------------------------------------------------------------------------',
      '1. SUMMARY VERDICT',
      '------------------------------------------------------------------------',
      record.summaryVerdict,
      '',
      '------------------------------------------------------------------------',
      '2. CONFIDENCE BREAKDOWN',
      '------------------------------------------------------------------------',
      `- Likely Real:      ${record.breakdown.likelyReal}%`,
      `- Likely Fake:      ${record.breakdown.likelyFake}%`,
      `- Suspicious:       ${record.breakdown.suspicious}%`,
      '',
      '------------------------------------------------------------------------',
      '3. KEY LINGUISTIC & CREDIBILITY INDICATORS',
      '------------------------------------------------------------------------',
      ...record.indicators.map((ind, idx) => `${idx + 1}. ${ind}`),
      '',
      '------------------------------------------------------------------------',
      '4. VERIFIED WEB SOURCES & CITATIONS (GOOGLE SEARCH GROUNDING)',
      '------------------------------------------------------------------------',
      ...(citations.length > 0
        ? citations.map((c, idx) => `${idx + 1}. ${c.title} — ${c.url}`)
        : ['No live web grounding citations were attached to this record.']),
      '',
      '------------------------------------------------------------------------',
      '5. TEXT PREPROCESSING SUMMARY',
      '------------------------------------------------------------------------',
      `- Total Word Count:      ${record.preprocessing.wordCount}`,
      `- Cleaned Token Count:   ${record.preprocessing.cleanedTokenCount}`,
      `- Unique Key Tokens:     ${record.preprocessing.uniqueTokenCount}`,
      `- Detected Tone:         ${record.preprocessing.detectedTone}`,
      '',
      '------------------------------------------------------------------------',
      '6. SUBMITTED ARTICLE TEXT',
      '------------------------------------------------------------------------',
      record.content,
      '',
      '------------------------------------------------------------------------',
      'ETHICAL DISCLAIMER',
      '------------------------------------------------------------------------',
      'Automated AI Preliminary Assessment — This result indicates textual',
      'characteristics and does not constitute absolute proof. Always verify',
      'critical claims using reliable primary sources.',
      '========================================================================',
    ];
    return lines.join('\n');
  },

  downloadVerificationReport(record: NewsRecord): void {
    const reportText = GeminiAnalysisService.formatReportText(record);
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.recordCode}-verification-report.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
