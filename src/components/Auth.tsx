import { useEffect, useState, type FormEvent } from 'react';
import { LogIn, UserPlus, Shield, User as UserIcon, AlertCircle, ArrowLeft } from 'lucide-react';
import { authApi, setStoredToken } from '../services/api';
import { TrueScanEmblem } from './Header';
import type { User } from '../types';

interface AuthProps {
  mode: 'login' | 'register';
  onModeChange: (mode: 'login' | 'register') => void;
  onBackHome: () => void;
  onAuthenticated: (user: User) => void;
}

export function Auth({ mode, onModeChange, onBackHome, onAuthenticated }: AuthProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setError(null);
  }, [mode]);

  const switchMode = (next: 'login' | 'register') => {
    setError(null);
    onModeChange(next);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (!fullName.trim() || fullName.trim().length < 2) {
        setError('Full Name is required (at least 2 characters).');
        return;
      }
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and Confirm Password do not match.');
        return;
      }
    } else {
      if (!email.trim() || !password) {
        setError('Email and password are required.');
        return;
      }
    }

    setLoading(true);
    try {
      const result =
        mode === 'register'
          ? await authApi.register({
              fullName: fullName.trim(),
              email: email.trim(),
              password,
              confirmPassword,
            })
          : await authApi.login({
              email: email.trim(),
              password,
            });

      setStoredToken(result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async (role: 'user' | 'admin') => {
    setError(null);
    setLoading(true);
    try {
      const result = await authApi.demoLogin(role);
      setStoredToken(result.token);
      onAuthenticated(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vp-auth-page">
      <header className="vp-header">
        <div className="vp-header-left">
          <a
            href="/"
            className="vp-brand"
            style={{ textDecoration: 'none' }}
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
            title="Back to TrueScan.AI"
          >
            <TrueScanEmblem />
            <div className="vp-brand-titles">
              <span className="vp-brand-name">TrueScan.AI</span>
              <span className="vp-brand-sub">AI-Based Fake News Detection System</span>
            </div>
          </a>
        </div>

        <div className="vp-header-auth">
          <a
            href="/"
            className="vp-btn vp-btn-sm"
            style={{ textDecoration: 'none' }}
            onClick={(e) => {
              e.preventDefault();
              onBackHome();
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to TrueScan.AI</span>
          </a>
        </div>
      </header>

      <main className="vp-auth-page-main">
        <div className="vp-auth-page-inner">
          <p className="vp-site-sub">From TrueScan.AI — User &amp; Editorial Access</p>
          <h1 className="vp-h1">
            {mode === 'login' ? 'Sign In to TrueScan.AI' : 'Create a TrueScan.AI Account'}
          </h1>

          <div className="vp-auth-container">
            <div className="vp-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`vp-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`vp-tab ${mode === 'register' ? 'active' : ''}`}
                onClick={() => switchMode('register')}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="vp-notice error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {mode === 'register' && (
                <div className="vp-field">
                  <label htmlFor="auth-fullname" className="vp-label">
                    Full Name
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    className="vp-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Dr. Clara Vance"
                    autoComplete="name"
                    required
                  />
                </div>
              )}

              <div className="vp-field">
                <label htmlFor="auth-email" className="vp-label">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  className="vp-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.org"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="vp-field">
                <label htmlFor="auth-password" className="vp-label">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  className="vp-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                />
              </div>

              {mode === 'register' && (
                <div className="vp-field">
                  <label htmlFor="auth-confirm-password" className="vp-label">
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm-password"
                    type="password"
                    className="vp-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                className="vp-btn vp-btn-primary"
                style={{ width: '100%' }}
                disabled={loading}
              >
                {mode === 'login' ? <LogIn size={15} /> : <UserPlus size={15} />}
                <span>
                  {loading
                    ? 'Authenticating...'
                    : mode === 'login'
                    ? 'Sign In'
                    : 'Create General User Account'}
                </span>
              </button>
            </form>

            <div className="vp-demo-box">
              <div style={{ fontSize: '0.82rem', color: 'var(--vp-text-muted)', marginBottom: 8 }}>
                <strong>Quick Presentation Access</strong> — One-click demo accounts:
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="vp-btn"
                  style={{ flex: 1 }}
                  disabled={loading}
                  onClick={() => handleDemo('user')}
                >
                  <UserIcon size={14} />
                  <span>Demo User</span>
                </button>
                <button
                  type="button"
                  className="vp-btn"
                  style={{ flex: 1 }}
                  disabled={loading}
                  onClick={() => handleDemo('admin')}
                >
                  <Shield size={14} />
                  <span>Demo Admin</span>
                </button>
              </div>
            </div>

            <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.85rem' }}>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onBackHome();
                }}
              >
                &larr; Back to TrueScan.AI
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
