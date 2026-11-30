import { useState, type FormEvent } from 'react';
import { Menu, Search, LogOut, UserCheck, Shield } from 'lucide-react';
import type { NavPage, User } from '../types';

interface HeaderProps {
  user: User | null;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onNavigate: (page: NavPage) => void;
  onQuickSearch: (query: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
}

export function TrueScanEmblem() {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Globe outline */}
      <circle cx="18" cy="19" r="14" fill="#F8F9FA" stroke="#54595D" strokeWidth="1.5" />
      <ellipse cx="18" cy="19" rx="6.5" ry="14" stroke="#A2A9B1" strokeWidth="1.1" />
      <path d="M4.5 19H31.5" stroke="#A2A9B1" strokeWidth="1.1" />
      <path d="M6.5 12.5H29.5" stroke="#A2A9B1" strokeWidth="1.0" />
      <path d="M6.5 25.5H29.5" stroke="#A2A9B1" strokeWidth="1.0" />
      {/* Magnifying glass & editorial check */}
      <circle cx="25.5" cy="24.5" r="7.5" fill="#FFFFFF" stroke="#3366CC" strokeWidth="2.2" />
      <path d="M31 30L36.5 35.5" stroke="#202122" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M22.3 24.6L24.5 26.8L28.8 22.3"
        stroke="#14866D"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Header({
  user,
  sidebarCollapsed,
  onToggleSidebar,
  onNavigate,
  onQuickSearch,
  onOpenAuth,
  onLogout,
}: HeaderProps) {
  const [searchText, setSearchText] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onQuickSearch(searchText.trim());
  };

  return (
    <header className="vp-header">
      <div className="vp-header-left">
        <button
          type="button"
          className="vp-menu-btn"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
          title={sidebarCollapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'}
        >
          <Menu size={18} />
        </button>

        <button
          type="button"
          className="vp-brand"
          onClick={() => onNavigate('submit')}
          title="TrueScan.AI — Main Page"
        >
          <TrueScanEmblem />
          <div className="vp-brand-titles">
            <span className="vp-brand-name">TrueScan.AI</span>
            <span className="vp-brand-sub">AI-Based Fake News Detection System</span>
          </div>
        </button>
      </div>

      <div className="vp-header-search">
        <form className="vp-search-form" onSubmit={handleSubmit} role="search">
          <input
            type="search"
            className="vp-search-input"
            placeholder="Search verified articles, sources, or record IDs..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="Global quick search"
          />
          <button type="submit" className="vp-search-btn">
            <Search size={14} />
            <span>Search</span>
          </button>
        </form>
      </div>

      <div className="vp-header-auth">
        {user ? (
          <>
            <span className="vp-user-pill">
              {user.role === 'admin' ? <Shield size={14} /> : <UserCheck size={14} />}
              <span>{user.fullName}</span>
              <span className={`vp-role-chip ${user.role}`}>
                {user.role === 'admin' ? 'Admin' : 'User'}
              </span>
            </span>
            <button type="button" className="vp-btn vp-btn-sm" onClick={onLogout}>
              <LogOut size={13} />
              <span>Log out</span>
            </button>
          </>
        ) : (
          <>
            <a
              href="/register"
              className="vp-link-btn"
              onClick={(e) => {
                e.preventDefault();
                onOpenAuth('register');
              }}
            >
              Create account
            </a>
            <span style={{ color: 'var(--vp-border)' }}>|</span>
            <a
              href="/login"
              className="vp-btn vp-btn-sm vp-btn-primary"
              style={{ textDecoration: 'none' }}
              onClick={(e) => {
                e.preventDefault();
                onOpenAuth('login');
              }}
            >
              Sign in
            </a>
          </>
        )}
      </div>
    </header>
  );
}
