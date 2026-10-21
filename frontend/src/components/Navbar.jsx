import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FileText,
  Menu,
  X,
  LayoutDashboard,
  Settings,
  LogOut,
  ArrowRight,
  Briefcase,
  Code2,
  FileCheck2,
  Wrench,
  Layout,
  Compass,
} from 'lucide-react';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, loading: authLoading, token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const closeMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate('/');
  };

  const isCurrent = (path) => location.pathname === path;
  const isRestoring = authLoading && Boolean(token);

  return (
    <header className="navbar-wrapper">
      <div className="navbar-container">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="navbar-brand" onClick={closeMenu}>
          <div className="brand-logo-mark">
            <FileText size={17} />
          </div>
          <span className="brand-name">
            ResumeZ <span className="brand-ai">AI</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="desktop-nav">
          {isRestoring ? (
            <div className="nav-restoring-placeholder" aria-hidden="true">
              <span className="nav-placeholder-chip" />
              <span className="nav-placeholder-chip" />
              <span className="nav-placeholder-chip" />
            </div>
          ) : !isAuthenticated ? (
            <>
              <a href="/#features" className="nav-link">Features</a>
              <Link to="/templates" className="nav-link">Templates</Link>
              <a href="/#how-it-works" className="nav-link">How it Works</a>
              <a href="/#faq" className="nav-link">FAQ</a>
            </>
          ) : (
            <>
              <Link
                to="/dashboard"
                className={`nav-link ${isCurrent('/dashboard') ? 'active' : ''}`}
              >
                <LayoutDashboard size={15} />
                <span>Overview</span>
              </Link>
              <Link
                to="/tools"
                className={`nav-link ${isCurrent('/tools') ? 'active' : ''}`}
              >
                <Wrench size={15} />
                <span>Tools Hub</span>
              </Link>
              <Link
                to="/templates"
                className={`nav-link ${isCurrent('/templates') ? 'active' : ''}`}
              >
                <Layout size={15} />
                <span>Templates</span>
              </Link>
              <Link
                to="/builder"
                className={`nav-link ${isCurrent('/builder') || location.pathname.startsWith('/editor/') ? 'active' : ''}`}
              >
                <FileText size={15} />
                <span>Resume Builder</span>
              </Link>
              <Link
                to="/ats-analyzer"
                className={`nav-link ${isCurrent('/ats-analyzer') ? 'active' : ''}`}
              >
                <FileCheck2 size={15} />
                <span>ATS Analyzer</span>
              </Link>
              <Link
                to="/interview-prep"
                className={`nav-link ${isCurrent('/interview-prep') ? 'active' : ''}`}
              >
                <Code2 size={15} />
                <span>Interview Prep</span>
              </Link>
              <Link
                to="/settings"
                className={`nav-link ${isCurrent('/settings') ? 'active' : ''}`}
              >
                <Settings size={15} />
                <span>Settings</span>
              </Link>
            </>
          )}
        </nav>

        {/* Action Controls */}
        <div className="navbar-actions">

          {isRestoring ? (
            <div className="auth-restoring-spinner" aria-hidden="true">
              <span className="spinner-sm" />
            </div>
          ) : !isAuthenticated ? (
            <div className="auth-btns">
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                <span>Get Started</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="user-nav-menu">
              <span className="user-email-chip" title={user?.email}>
                {user?.email}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
                title="Log out"
              >
                <LogOut size={14} />
                <span>Log out</span>
              </button>
            </div>
          )}

          {/* Mobile hamburger button */}
          <button
            type="button"
            className="mobile-toggle-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <nav className="mobile-nav-links">
            {!isAuthenticated ? (
              <>
                <a href="/#features" onClick={closeMenu}>Features</a>
                <a href="/#templates" onClick={closeMenu}>Templates</a>
                <a href="/#how-it-works" onClick={closeMenu}>How it Works</a>
                <a href="/#faq" onClick={closeMenu}>FAQ</a>
                <div className="mobile-auth-actions">
                  <Link to="/login" className="btn btn-ghost" onClick={closeMenu}>
                    Log in
                  </Link>
                  <Link to="/register" className="btn btn-primary" onClick={closeMenu}>
                    Get Started
                  </Link>
                </div>
              </>
            ) : (
              <>
                <Link to="/dashboard" onClick={closeMenu}>
                  <LayoutDashboard size={18} />
                  <span>Overview</span>
                </Link>
                <Link to="/tools" onClick={closeMenu}>
                  <Wrench size={18} />
                  <span>Tools Hub</span>
                </Link>
                <Link to="/templates" onClick={closeMenu}>
                  <Layout size={18} />
                  <span>Templates</span>
                </Link>
                <Link to="/builder" onClick={closeMenu}>
                  <FileText size={18} />
                  <span>Resume Builder</span>
                </Link>
                <Link to="/ats-analyzer" onClick={closeMenu}>
                  <FileCheck2 size={18} />
                  <span>ATS Analyzer</span>
                </Link>
                <Link to="/interview-prep" onClick={closeMenu}>
                  <Code2 size={18} />
                  <span>Interview Prep</span>
                </Link>
                <Link to="/job-matcher" onClick={closeMenu}>
                  <Briefcase size={18} />
                  <span>Job Matcher</span>
                </Link>
                <Link to="/roadmap" onClick={closeMenu}>
                  <Compass size={18} />
                  <span>Career Roadmap</span>
                </Link>
                <Link to="/settings" onClick={closeMenu}>
                  <Settings size={18} />
                  <span>Settings ({user?.email})</span>
                </Link>
                <button type="button" className="btn btn-outline" onClick={handleLogout}>
                  <LogOut size={16} />
                  <span>Log out</span>
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
