import type { AdminStats, HistoryFilters, NewsRecord, SampleArticle, User } from '../types';

const TOKEN_STORAGE_KEY = 'truescan_ai_auth_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const authApi = {
  me: () => request<{ user: User | null }>('/api/auth/me'),
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  demoLogin: (role: 'user' | 'admin') =>
    request<{ token: string; user: User }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),
  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),
};

export const articlesApi = {
  getSamples: () => request<{ samples: SampleArticle[] }>('/api/articles/samples'),
  list: (filters: Partial<HistoryFilters> = {}) => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.category && filters.category !== 'All') params.set('category', filters.category);
    if (filters.classification && filters.classification !== 'All') {
      params.set('classification', filters.classification);
    }
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);
    const qs = params.toString();
    return request<{ articles: NewsRecord[] }>(`/api/articles${qs ? `?${qs}` : ''}`);
  },
  getById: (id: number) => request<{ article: NewsRecord }>(`/api/articles/${id}`),
  analyze: (payload: {
    title: string;
    content: string;
    source?: string;
    category?: string;
  }) =>
    request<{ article: NewsRecord }>('/api/articles/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const adminApi = {
  getStats: () => request<AdminStats>('/api/admin/stats'),
  getUsers: () => request<{ users: User[] }>('/api/admin/users'),
  setUserStatus: (userId: number, isActive: boolean) =>
    request<{ user: User }>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  deleteArticle: (articleId: number) =>
    request<{ ok: boolean }>(`/api/admin/articles/${articleId}`, {
      method: 'DELETE',
    }),
  setGeminiKey: (apiKey: string) =>
    request<{ geminiConfigured: boolean }>('/api/admin/settings/gemini-key', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    }),
};
