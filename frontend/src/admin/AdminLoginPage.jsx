import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from './AdminAuthContext';
import { ShieldAlert, Lock, Mail, Eye, EyeOff, Loader2, KeyRound } from 'lucide-react';
import './admin.css';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  const { login, isAuthenticated } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const destination = location.state?.from?.pathname || '/admin';

  // If already authenticated, redirect straight to /admin
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutSeconds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      if (err.status === 429 && err.retryAfter) {
        setLockoutSeconds(err.retryAfter);
        setErrorMessage(
          `Security lockout: Too many failed login attempts. Please wait ${err.retryAfter} seconds.`
        );
      } else if (err.status === 503) {
        setErrorMessage(
          'Admin portal is unconfigured on this backend. Please configure ADMIN_EMAIL and ADMIN_PASSWORD in your backend environment.'
        );
      } else if (err.status === 401) {
        setErrorMessage('Invalid administrator credentials.');
      } else {
        setErrorMessage(err.message || 'Authentication failed. Please check network.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="admin-portal admin-login-wrapper">
      <div className="admin-login-card">
        {/* Security Header */}
        <div className="admin-login-header">
          <div className="admin-badge-icon">
            <KeyRound size={26} />
          </div>
          <div className="admin-security-pill">
            <span className="security-dot" />
            SECURE RESTRICTED ACCESS
          </div>
          <h1 className="admin-login-title">
            ResumeZ <span className="accent-text">Admin</span> Portal
          </h1>
          <p className="admin-login-subtitle">
            Internal administration console. Authorized personnel only.
          </p>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="admin-alert-banner" role="alert">
            <ShieldAlert size={18} className="alert-icon" />
            <div className="alert-content">
              <span>{errorMessage}</span>
              {lockoutSeconds > 0 && (
                <span className="lockout-timer">
                  Unlock in {lockoutSeconds}s
                </span>
              )}
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="admin-form-group">
            <label htmlFor="admin-email">Administrator Email</label>
            <div className="admin-input-wrapper">
              <Mail size={16} className="input-icon" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@resumez.ai"
                required
                autoComplete="email"
                disabled={isSubmitting || lockoutSeconds > 0}
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label htmlFor="admin-password">Administrator Password</label>
            <div className="admin-input-wrapper">
              <Lock size={16} className="input-icon" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••••••"
                required
                autoComplete="current-password"
                disabled={isSubmitting || lockoutSeconds > 0}
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="admin-submit-btn"
            disabled={isSubmitting || lockoutSeconds > 0}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="btn-spinner" />
                <span>Authenticating...</span>
              </>
            ) : lockoutSeconds > 0 ? (
              <span>Locked ({lockoutSeconds}s)</span>
            ) : (
              <span>Access Admin Dashboard</span>
            )}
          </button>
        </form>

        <div className="admin-login-footer">
          <p>All administrative access attempts are monitored and rate limited.</p>
        </div>
      </div>
    </div>
  );
}
