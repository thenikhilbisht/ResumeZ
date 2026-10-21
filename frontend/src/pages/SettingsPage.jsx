import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, ShieldCheck, Mail, LogOut, CheckCircle2 } from 'lucide-react';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="settings-page">
      <div className="settings-container" style={{ marginTop: '32px' }}>
        <div className="settings-header">
          <h1 className="settings-title">Account Settings</h1>
          <p className="settings-subtitle">Manage your profile, authentication status, and security protocols</p>
        </div>

        <div className="settings-card">
          <div className="card-section-header">
            <User size={20} className="section-icon" />
            <div>
              <h3>Profile Information</h3>
              <p>Safe verified account details from the server</p>
            </div>
          </div>

          <div className="settings-fields-grid">
            <div className="settings-field">
              <span className="field-label">User ID</span>
              <span className="field-value mono">#{user?.id || '—'}</span>
            </div>

            <div className="settings-field">
              <span className="field-label">Email Address</span>
              <div className="field-value-with-icon">
                <Mail size={16} />
                <span>{user?.email || '—'}</span>
              </div>
            </div>

            <div className="settings-field">
              <span className="field-label">Account Status</span>
              <div className="field-value-badge">
                <CheckCircle2 size={14} className="badge-icon" />
                <span>{user?.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            </div>

            <div className="settings-field">
              <span className="field-label">Security Protocol</span>
              <div className="field-value-badge">
                <ShieldCheck size={14} className="badge-icon" />
                <span>Argon2id Hash Protected</span>
              </div>
            </div>
          </div>

          <div className="card-divider" />

          <div className="settings-actions-row">
            <div>
              <h4>Session Management</h4>
              <p>End your active session on this device</p>
            </div>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
