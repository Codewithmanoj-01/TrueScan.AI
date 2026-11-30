import {
  FileText,
  History,
  BookOpen,
  FlaskConical,
  ShieldAlert,
  LogIn,
} from 'lucide-react';
import type { NavPage, User } from '../types';

interface SidebarProps {
  activePage: NavPage;
  collapsed: boolean;
  user: User | null;
  hasActiveResult: boolean;
  onNavigate: (page: NavPage) => void;
}

export function Sidebar({
  activePage,
  collapsed,
  user,
  hasActiveResult,
  onNavigate,
}: SidebarProps) {
  return (
    <aside className={`vp-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Main navigation">
      <div className="vp-sidebar-group">
        <h2 className="vp-sidebar-heading">Navigation</h2>
        <ul className="vp-sidebar-nav">
          <li>
            <button
              type="button"
              className={`vp-sidebar-link ${activePage === 'submit' ? 'active' : ''}`}
              onClick={() => onNavigate('submit')}
            >
              <FileText size={15} />
              <span>Main Page (Submit News)</span>
            </button>
          </li>
          {hasActiveResult && (
            <li>
              <button
                type="button"
                className={`vp-sidebar-link ${activePage === 'result' ? 'active' : ''}`}
                onClick={() => onNavigate('result')}
              >
                <BookOpen size={15} />
                <span>Current Result Dossier</span>
              </button>
            </li>
          )}
          <li>
            <button
              type="button"
              className={`vp-sidebar-link ${activePage === 'history' ? 'active' : ''}`}
              onClick={() => onNavigate('history')}
            >
              <History size={15} />
              <span>Detection History</span>
            </button>
          </li>
        </ul>
      </div>

      <div className="vp-sidebar-group">
        <h2 className="vp-sidebar-heading">Editorial Reference</h2>
        <ul className="vp-sidebar-nav">
          <li>
            <button
              type="button"
              className={`vp-sidebar-link ${activePage === 'guidelines' ? 'active' : ''}`}
              onClick={() => onNavigate('guidelines')}
            >
              <BookOpen size={15} />
              <span>Verification Guidelines</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className={`vp-sidebar-link ${activePage === 'samples' ? 'active' : ''}`}
              onClick={() => onNavigate('samples')}
            >
              <FlaskConical size={15} />
              <span>Sample Articles</span>
            </button>
          </li>
        </ul>
      </div>

      {user?.role === 'admin' && (
        <div className="vp-sidebar-group">
          <h2 className="vp-sidebar-heading">Administration</h2>
          <ul className="vp-sidebar-nav">
            <li>
              <button
                type="button"
                className={`vp-sidebar-link ${activePage === 'admin' ? 'active' : ''}`}
                onClick={() => onNavigate('admin')}
              >
                <ShieldAlert size={15} />
                <span>Administrator Portal</span>
              </button>
            </li>
          </ul>
        </div>
      )}

      {!user && (
        <div className="vp-sidebar-group">
          <h2 className="vp-sidebar-heading">Account</h2>
          <ul className="vp-sidebar-nav">
            <li>
              <button
                type="button"
                className={`vp-sidebar-link ${activePage === 'auth' ? 'active' : ''}`}
                onClick={() => onNavigate('auth')}
              >
                <LogIn size={15} />
                <span>Sign In / Register</span>
              </button>
            </li>
          </ul>
        </div>
      )}

      <div className="vp-sidebar-note">
        <strong>Editorial Notice</strong>
        <div style={{ marginTop: 4 }}>
          TrueScan.AI performs automated linguistic and source-credibility screening. Results are
          advisory and should be cross-checked with primary sources.
        </div>
      </div>
    </aside>
  );
}
