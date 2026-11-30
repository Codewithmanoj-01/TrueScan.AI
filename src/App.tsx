import { useEffect, useState, useCallback } from 'react';
import { authApi, articlesApi, setStoredToken } from './services/api';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Auth } from './components/Auth';
import { NewsSubmission } from './components/NewsSubmission';
import { DetectionResultView } from './components/DetectionResultView';
import { DetectionHistory } from './components/DetectionHistory';
import { AdminDashboard } from './components/AdminDashboard';
import { VerificationGuidelines } from './components/VerificationGuidelines';
import { SampleArticles } from './components/SampleArticles';
import type { NavPage, NewsRecord, SampleArticle, User } from './types';

function resolveRouteFromPath(pathname: string): {
  page: NavPage;
  authMode: 'login' | 'register';
} {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/login') return { page: 'auth', authMode: 'login' };
  if (normalized === '/register') return { page: 'auth', authMode: 'register' };
  if (normalized === '/history') return { page: 'history', authMode: 'login' };
  if (normalized === '/guidelines') return { page: 'guidelines', authMode: 'login' };
  if (normalized === '/samples') return { page: 'samples', authMode: 'login' };
  if (normalized === '/admin') return { page: 'admin', authMode: 'login' };
  return { page: 'submit', authMode: 'login' };
}

function pathForPage(page: NavPage, authMode: 'login' | 'register'): string {
  switch (page) {
    case 'auth':
      return authMode === 'register' ? '/register' : '/login';
    case 'history':
      return '/history';
    case 'guidelines':
      return '/guidelines';
    case 'samples':
      return '/samples';
    case 'admin':
      return '/admin';
    case 'result':
      return '/result';
    case 'submit':
    default:
      return '/';
  }
}

export function App() {
  const initialRoute = resolveRouteFromPath(window.location.pathname);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialRoute.authMode);
  const [activePage, setActivePage] = useState<NavPage>(initialRoute.page);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [samples, setSamples] = useState<SampleArticle[]>([]);
  const [prefillSample, setPrefillSample] = useState<SampleArticle | null>(null);
  const [activeResult, setActiveResult] = useState<NewsRecord | null>(null);
  const [historySearch, setHistorySearch] = useState('');

  const navigateTo = useCallback(
    (page: NavPage, nextAuthMode: 'login' | 'register' = authMode) => {
      setActivePage(page);
      if (page === 'auth') {
        setAuthMode(nextAuthMode);
      }
      const targetPath = pathForPage(page, nextAuthMode);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    },
    [authMode]
  );

  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveRouteFromPath(window.location.pathname);
      setActivePage(resolved.page);
      setAuthMode(resolved.authMode);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    authApi
      .me()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));

    articlesApi
      .getSamples()
      .then((res) => setSamples(res.samples))
      .catch(() => setSamples([]));
  }, []);

  // Guard /admin route once auth check finishes
  useEffect(() => {
    if (authReady && activePage === 'admin' && user?.role !== 'admin') {
      navigateTo('auth', 'login');
    }
  }, [authReady, activePage, user, navigateTo]);

  const handleClearPrefill = useCallback(() => {
    setPrefillSample(null);
  }, []);

  const handleNavigate = (page: NavPage) => {
    if (page === 'admin' && user?.role !== 'admin') {
      navigateTo('auth', 'login');
      return;
    }
    navigateTo(page, page === 'auth' ? 'login' : authMode);
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    navigateTo('auth', mode);
  };

  const handleAuthenticated = (loggedInUser: User) => {
    setUser(loggedInUser);
    navigateTo('submit');
  };

  const handleLogout = async () => {
    await authApi.logout().catch(() => {});
    setStoredToken(null);
    setUser(null);
    if (activePage === 'admin') {
      navigateTo('submit');
    }
  };

  const handleQuickSearch = (query: string) => {
    setHistorySearch(query);
    navigateTo('history');
  };

  const handleAnalysisComplete = (record: NewsRecord) => {
    setActiveResult(record);
    navigateTo('result');
  };

  const handleViewArticle = (record: NewsRecord) => {
    setActiveResult(record);
    navigateTo('result');
  };

  const handleLoadSampleIntoAnalyzer = (sample: SampleArticle) => {
    setPrefillSample(sample);
    navigateTo('submit');
  };

  if (activePage === 'auth') {
    return (
      <Auth
        mode={authMode}
        onModeChange={(nextMode) => navigateTo('auth', nextMode)}
        onBackHome={() => navigateTo('submit')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div>
      <Header
        user={user}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
        onNavigate={handleNavigate}
        onQuickSearch={handleQuickSearch}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      <div className="vp-shell">
        <Sidebar
          activePage={activePage}
          collapsed={sidebarCollapsed}
          user={user}
          hasActiveResult={Boolean(activeResult)}
          onNavigate={handleNavigate}
        />

        <main className="vp-main">
          {activePage === 'submit' && (
            <NewsSubmission
              samples={samples}
              prefillSample={prefillSample}
              onClearPrefill={handleClearPrefill}
              onAnalysisComplete={handleAnalysisComplete}
            />
          )}

          {activePage === 'result' && activeResult && (
            <DetectionResultView
              record={activeResult}
              onAnalyzeAnother={() => navigateTo('submit')}
              onViewHistory={() => navigateTo('history')}
            />
          )}

          {activePage === 'history' && (
            <DetectionHistory
              initialSearchQuery={historySearch}
              onViewArticle={handleViewArticle}
            />
          )}

          {activePage === 'guidelines' && (
            <VerificationGuidelines onGoSubmit={() => navigateTo('submit')} />
          )}

          {activePage === 'samples' && (
            <SampleArticles
              samples={samples}
              onLoadSampleIntoAnalyzer={handleLoadSampleIntoAnalyzer}
            />
          )}

          {activePage === 'admin' && user?.role === 'admin' && (
            <AdminDashboard currentUser={user} onViewArticle={handleViewArticle} />
          )}
        </main>
      </div>
    </div>
  );
}
