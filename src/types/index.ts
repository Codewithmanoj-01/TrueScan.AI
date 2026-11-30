export type UserRole = 'user' | 'admin';

export type ClassificationTier = 'Likely Real' | 'Likely Fake' | 'Suspicious';

export type NavPage =
  | 'submit'
  | 'result'
  | 'history'
  | 'guidelines'
  | 'samples'
  | 'admin'
  | 'auth';

export const ARTICLE_CATEGORIES = [
  'General',
  'Politics',
  'Technology',
  'Health',
  'Education',
  'Entertainment',
  'Business',
  'Science',
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  submissionCount?: number;
}

export interface ConfidenceBreakdown {
  likelyReal: number;
  likelyFake: number;
  suspicious: number;
}

export interface TextPreprocessingSummary {
  wordCount: number;
  cleanedTokenCount: number;
  uniqueTokenCount: number;
  detectedTone: string;
}

export interface GroundingCitation {
  title: string;
  url: string;
}

export interface NewsRecord {
  id: number;
  recordCode: string;
  userId: number | null;
  submittedByName: string;
  title: string;
  content: string;
  source: string;
  category: string;
  classification: ClassificationTier;
  confidenceScore: number;
  breakdown: ConfidenceBreakdown;
  indicators: string[];
  preprocessing: TextPreprocessingSummary;
  citations?: GroundingCitation[];
  webSearchQueries?: string[];
  summaryVerdict: string;
  modelUsed: string;
  createdAt: string;
}

export interface SampleArticle {
  id: string;
  label: string;
  expectedTier: ClassificationTier;
  title: string;
  source: string;
  category: ArticleCategory;
  content: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalArticles: number;
  breakdown: {
    likelyReal: { count: number; pct: number };
    likelyFake: { count: number; pct: number };
    suspicious: { count: number; pct: number };
  };
  categoryDistribution: Array<{
    category: string;
    count: number;
    pct: number;
  }>;
  geminiConfigured: boolean;
}

export interface HistoryFilters {
  q: string;
  category: string;
  classification: string;
  dateFrom: string;
  dateTo: string;
}
