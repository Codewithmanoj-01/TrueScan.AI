import { GoogleGenAI, Type } from '@google/genai';
import { getSetting } from '../db.js';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'but', 'by', 'for', 'from',
  'had', 'has', 'have', 'he', 'her', 'his', 'i', 'in', 'into', 'is', 'it', 'its',
  'of', 'on', 'or', 'our', 'out', 'she', 'that', 'the', 'their', 'them', 'there',
  'they', 'this', 'to', 'up', 'was', 'we', 'were', 'what', 'when', 'where', 'which',
  'who', 'will', 'with', 'would', 'you', 'your', 'about', 'after', 'all', 'also',
  'can', 'could', 'did', 'do', 'does', 'more', 'most', 'no', 'not', 'only', 'other',
  'over', 'said', 'some', 'such', 'than', 'then', 'these', 'those', 'very',
]);

export function preprocessText(title, content) {
  const combined = `${title} ${content}`.trim();
  const rawWords = combined.split(/\s+/).filter(Boolean);
  const wordCount = rawWords.length;

  const cleanedTokens = combined
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));

  const cleanedTokenCount = cleanedTokens.length;
  const uniqueTokenCount = new Set(cleanedTokens).size;

  return {
    wordCount,
    cleanedTokenCount,
    uniqueTokenCount,
  };
}

function normalizePercentages(realRaw, fakeRaw, suspiciousRaw, classification) {
  let r = Math.max(0, Number(realRaw) || 0);
  let f = Math.max(0, Number(fakeRaw) || 0);
  let s = Math.max(0, Number(suspiciousRaw) || 0);
  const total = r + f + s;

  if (total <= 0) {
    if (classification === 'Likely Real') return { likelyReal: 82, likelyFake: 6, suspicious: 12 };
    if (classification === 'Likely Fake') return { likelyReal: 5, likelyFake: 84, suspicious: 11 };
    return { likelyReal: 24, likelyFake: 22, suspicious: 54 };
  }

  r = Math.round((r / total) * 100);
  f = Math.round((f / total) * 100);
  s = 100 - r - f;

  if (s < 0) {
    if (r >= f) r += s;
    else f += s;
    s = 0;
  }

  const map = {
    'Likely Real': r,
    'Likely Fake': f,
    'Suspicious': s,
  };
  const maxVal = Math.max(r, f, s);
  if (map[classification] < maxVal) {
    const sorted = [
      { label: 'Likely Real', val: r },
      { label: 'Likely Fake', val: f },
      { label: 'Suspicious', val: s },
    ].sort((a, b) => b.val - a.val);
    classification = sorted[0].label;
  }

  return {
    likelyReal: r,
    likelyFake: f,
    suspicious: s,
    resolvedClassification: classification,
  };
}

function extractJsonFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty model response');
  }
  const trimmed = rawText.trim();
  // Strip optional markdown code fences
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Could not parse JSON from Gemini response');
  }
}

function extractGroundingCitations(response) {
  const metadata = response?.candidates?.[0]?.groundingMetadata;
  if (!metadata) {
    return { citations: [], webSearchQueries: [] };
  }

  const seenUrls = new Set();
  const citations = [];

  for (const chunk of metadata.groundingChunks || []) {
    const uri = chunk?.web?.uri;
    if (uri && !seenUrls.has(uri)) {
      seenUrls.add(uri);
      citations.push({
        title: chunk.web.title || uri,
        url: uri,
      });
    }
  }

  const webSearchQueries = Array.isArray(metadata.webSearchQueries)
    ? metadata.webSearchQueries.filter((q) => typeof q === 'string' && q.trim())
    : [];

  return { citations, webSearchQueries };
}

function runHeuristicFallback(title, content, source, category, prep) {
  const text = `${title}\n${content}`.toLowerCase();
  const rawCombined = `${title} ${content}`;

  const sensationalTerms = [
    'shocking', 'miracle', 'secret', 'exposed', 'banned', "they don't want you to know",
    '100% cure', 'overnight', 'mainstream media', 'cover-up', 'hoax', 'unbelievable',
    'leaked', 'urgent warning', 'instantly', 'guaranteed', 'hidden truth', 'conspiracy',
    'wake up', 'suppressed', 'big pharma', 'deep state', 'mind-blowing', 'destroy',
  ];

  const attributionTerms = [
    'according to', 'spokesperson', 'published in', 'peer-reviewed', 'university',
    'department', 'ministry', 'institute', 'data shows', 'researchers', 'survey',
    'officials said', 'reported by', 'reuters', 'associated press', 'journal',
    'percent', 'report', 'statement', 'announced', 'committee', 'confirmed',
  ];

  const hedgingTerms = [
    'unconfirmed', 'rumor', 'allegedly', 'viral post', 'sources claim', 'anonymous',
    'circulating online', 'could potentially', 'critics argue', 'unverified', 'speculation',
    'social media users', 'insider', 'without evidence', 'claimed',
  ];

  const exclamations = (rawCombined.match(/!/g) || []).length;
  const allCapsWords = (rawCombined.match(/\b[A-Z]{3,}\b/g) || []).filter(
    (w) => !['USA', 'WHO', 'NASA', 'BBC', 'CNN', 'GDP', 'API', 'CPU', 'MIT', 'FDA', 'SEC', 'UN', 'EU', 'UK'].includes(w)
  ).length;
  const quotePairs = (rawCombined.match(/["“”]/g) || []).length;

  let fakeSignals = 0;
  let realSignals = 0;
  let suspiciousSignals = 0;
  const indicators = [];

  const matchedSensational = sensationalTerms.filter((t) => text.includes(t));
  if (matchedSensational.length > 0) {
    fakeSignals += matchedSensational.length * 18;
    indicators.push(
      `Sensational or emotionally charged phrasing detected (${matchedSensational.slice(0, 3).map((s) => `"${s}"`).join(', ')}).`
    );
  }

  if (exclamations >= 2 || allCapsWords >= 2) {
    fakeSignals += 18;
    indicators.push(
      `Elevated typographic emphasis (${exclamations} exclamation marks, ${allCapsWords} all-caps tokens), typical of clickbait or alarmist framing.`
    );
  }

  const matchedAttribution = attributionTerms.filter((t) => text.includes(t));
  if (matchedAttribution.length >= 2) {
    realSignals += matchedAttribution.length * 14;
    indicators.push(
      `Multiple verifiable attribution markers present (${matchedAttribution.slice(0, 3).map((s) => `"${s}"`).join(', ')}).`
    );
  } else if (matchedAttribution.length === 0) {
    fakeSignals += 15;
    suspiciousSignals += 15;
    indicators.push('Absence of named primary sources, institutional attribution, or cited studies.');
  }

  if (quotePairs >= 2) {
    realSignals += 12;
    indicators.push('Contains direct quotation framing attributing statements to named or identifiable speakers.');
  }

  const matchedHedging = hedgingTerms.filter((t) => text.includes(t));
  if (matchedHedging.length > 0) {
    suspiciousSignals += matchedHedging.length * 20;
    indicators.push(
      `Unverified or speculative framing markers found (${matchedHedging.slice(0, 3).map((s) => `"${s}"`).join(', ')}).`
    );
  }

  const cleanSource = (source || '').trim().toLowerCase();
  if (cleanSource) {
    if (
      cleanSource.includes('reuters') ||
      cleanSource.includes('apnews') ||
      cleanSource.includes('bbc') ||
      cleanSource.includes('nature.com') ||
      cleanSource.includes('nytimes') ||
      cleanSource.includes('.gov') ||
      cleanSource.includes('.edu') ||
      cleanSource.includes('who.int')
    ) {
      realSignals += 22;
      indicators.push(`Submitted source metadata ("${source.trim()}") references an established institutional or journalistic domain.`);
    } else if (
      cleanSource.includes('truthfreedom') ||
      cleanSource.includes('secret') ||
      cleanSource.includes('viral') ||
      cleanSource.includes('patriotdaily') ||
      cleanSource.includes('click') ||
      cleanSource.includes('blog')
    ) {
      fakeSignals += 18;
      indicators.push(`Submitted source metadata ("${source.trim()}") exhibits non-standard or partisan blog-style naming patterns.`);
    } else {
      suspiciousSignals += 8;
      indicators.push(`Source provided ("${source.trim()}") requires independent editorial reputation verification.`);
    }
  } else {
    suspiciousSignals += 12;
    indicators.push('No publisher name or source URL was provided for cross-reference.');
  }

  if (prep.wordCount < 35) {
    suspiciousSignals += 18;
    indicators.push(`Short text length (${prep.wordCount} words) limits contextual verification and increases uncertainty.`);
  } else if (prep.wordCount >= 70 && realSignals > fakeSignals) {
    realSignals += 10;
    indicators.push(`Substantive article length (${prep.wordCount} words) with structured contextual detail.`);
  }

  let classification = 'Suspicious';
  const rawReal = 20 + realSignals;
  const rawFake = 15 + fakeSignals;
  const rawSuspicious = 25 + suspiciousSignals;

  if (rawFake >= rawReal + 15 && rawFake >= rawSuspicious) {
    classification = 'Likely Fake';
  } else if (rawReal >= rawFake + 15 && rawReal >= rawSuspicious) {
    classification = 'Likely Real';
  } else {
    classification = 'Suspicious';
  }

  const normalized = normalizePercentages(rawReal, rawFake, rawSuspicious, classification);
  const resolvedClass = normalized.resolvedClassification || classification;
  const confidenceScore =
    resolvedClass === 'Likely Real'
      ? normalized.likelyReal
      : resolvedClass === 'Likely Fake'
      ? normalized.likelyFake
      : normalized.suspicious;

  let detectedTone = 'Neutral / Informative';
  if (matchedSensational.length >= 2 || exclamations >= 2) {
    detectedTone = 'Sensational / Alarmist';
  } else if (matchedHedging.length >= 2 || resolvedClass === 'Suspicious') {
    detectedTone = 'Speculative / Unverified';
  } else if (matchedAttribution.length >= 2) {
    detectedTone = 'Objective / Journalistic';
  }

  const summaryMap = {
    'Likely Real': `Linguistic and structural screening of this ${category.toLowerCase()} submission indicates an objective reporting style backed by explicit attribution cues and low sensationalism. No major fabrication markers were identified in the submitted text.`,
    'Likely Fake': `Textual analysis detected strong indicators commonly associated with fabricated or misleading reporting, including hyperbolic phrasing, absence of verifiable primary attribution, and high emotional urgency.`,
    'Suspicious': `The submitted ${category.toLowerCase()} claim contains mixed credibility signals—such as unverified assertions, speculative hedging, or missing source provenance—requiring independent cross-checking against authoritative primary records.`,
  };

  return {
    classification: resolvedClass,
    confidenceScore,
    breakdown: {
      likelyReal: normalized.likelyReal,
      likelyFake: normalized.likelyFake,
      suspicious: normalized.suspicious,
    },
    indicators: indicators.slice(0, 6),
    summaryVerdict: summaryMap[resolvedClass],
    preprocessing: {
      ...prep,
      detectedTone,
    },
    citations: [],
    webSearchQueries: [],
    modelUsed: 'Linguistic Heuristic Engine (No Gemini Key Configured)',
  };
}

export function getActiveGeminiKey() {
  const dbKey = getSetting('gemini_api_key');
  if (dbKey && dbKey.trim()) return dbKey.trim();
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }
  return null;
}

function buildStructuredResult(parsed, prep, citations, webSearchQueries, modelUsed) {
  const validClasses = ['Likely Real', 'Likely Fake', 'Suspicious'];
  const baseClass = validClasses.includes(parsed.classification)
    ? parsed.classification
    : 'Suspicious';

  const normalized = normalizePercentages(
    parsed.likelyRealPct,
    parsed.likelyFakePct,
    parsed.suspiciousPct,
    baseClass
  );
  const resolvedClass = normalized.resolvedClassification || baseClass;
  const confidenceScore =
    resolvedClass === 'Likely Real'
      ? normalized.likelyReal
      : resolvedClass === 'Likely Fake'
      ? normalized.likelyFake
      : normalized.suspicious;

  return {
    classification: resolvedClass,
    confidenceScore,
    breakdown: {
      likelyReal: normalized.likelyReal,
      likelyFake: normalized.likelyFake,
      suspicious: normalized.suspicious,
    },
    indicators:
      Array.isArray(parsed.indicators) && parsed.indicators.length > 0
        ? parsed.indicators.slice(0, 6)
        : ['Automated classification completed based on overall textual coherence and attribution structure.'],
    summaryVerdict:
      parsed.summaryVerdict ||
      'Automated editorial screening evaluated headline framing, source attribution, and body language.',
    preprocessing: {
      ...prep,
      detectedTone: parsed.detectedTone || 'Analytical / Neutral',
    },
    citations,
    webSearchQueries,
    modelUsed,
  };
}

export async function analyzeNewsArticle({ title, content, source = '', category = 'General' }) {
  const prep = preprocessText(title, content);
  const apiKey = getActiveGeminiKey();

  if (!apiKey) {
    return runHeuristicFallback(title, content, source, category, prep);
  }

  const ai = new GoogleGenAI({ apiKey });

  const basePrompt = `You are an authoritative, neutral editorial news-verification analyst for TrueScan.AI.
Analyze the following news submission on its linguistic patterns, factual plausibility, attribution quality, sensationalism, internal consistency, and real-time corroboration via Google Search when available.

Classify the article into STRICTLY ONE of:
- "Likely Real"
- "Likely Fake"
- "Suspicious"

Requirements:
1. Provide confidence percentages for all three labels (likelyRealPct, likelyFakePct, suspiciousPct) that sum strictly to 100.
2. Provide 4 to 6 concise, specific Key Linguistic & Credibility Indicators explaining why the text received this classification (referencing any corroborating or contradicting real-time web evidence found).
3. Provide a 2-sentence authoritative editorial summaryVerdict.
4. Provide a concise detectedTone label (e.g., "Objective / Journalistic", "Sensational / Alarmist", "Speculative / Unverified", "Satirical / Opinionated").

Submission metadata:
- Category: ${category || 'General'}
- Source URL / Publisher: ${source || 'Not provided'}
- Headline: ${title}
- Article Content:
${content}`;

  // Primary path: Gemini 2.5 Flash with Google Search grounding enabled
  try {
    const groundedPrompt = `${basePrompt}

Return ONLY a valid JSON object (no markdown fences or commentary) with exact keys:
{
  "classification": "Likely Real" | "Likely Fake" | "Suspicious",
  "likelyRealPct": number,
  "likelyFakePct": number,
  "suspiciousPct": number,
  "detectedTone": string,
  "summaryVerdict": string,
  "indicators": string[]
}`;

    const groundedResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: groundedPrompt,
      config: {
        temperature: 0.2,
        tools: [{ googleSearch: {} }],
      },
    });

    const parsed = extractJsonFromText(groundedResponse.text);
    const { citations, webSearchQueries } = extractGroundingCitations(groundedResponse);
    const modelLabel =
      citations.length > 0 || webSearchQueries.length > 0
        ? 'Gemini 2.5 Flash (Google Search Grounded)'
        : 'Gemini 2.5 Flash (Search Grounding Enabled)';

    return buildStructuredResult(parsed, prep, citations, webSearchQueries, modelLabel);
  } catch (groundedErr) {
    console.warn(
      'Grounded Gemini call failed, retrying structured JSON call without search tool:',
      groundedErr?.message || groundedErr
    );
  }

  // Secondary path: Structured JSON schema without Google Search tool
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: basePrompt,
      config: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            classification: {
              type: Type.STRING,
              enum: ['Likely Real', 'Likely Fake', 'Suspicious'],
            },
            likelyRealPct: { type: Type.NUMBER },
            likelyFakePct: { type: Type.NUMBER },
            suspiciousPct: { type: Type.NUMBER },
            detectedTone: { type: Type.STRING },
            summaryVerdict: { type: Type.STRING },
            indicators: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'classification',
            'likelyRealPct',
            'likelyFakePct',
            'suspiciousPct',
            'detectedTone',
            'summaryVerdict',
            'indicators',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text);
    return buildStructuredResult(parsed, prep, [], [], 'Gemini 2.5 Flash');
  } catch (err) {
    console.warn('Gemini API call failed, using heuristic fallback:', err?.message || err);
    const fallback = runHeuristicFallback(title, content, source, category, prep);
    fallback.modelUsed = 'Linguistic Heuristic Engine (Gemini Fallback)';
    return fallback;
  }
}
