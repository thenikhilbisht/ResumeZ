import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from './AdminAuthContext';
import { Shield } from 'lucide-react';

export default function AdminProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="admin-loading-screen" style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#08090b',
        color: '#ffffff',
        gap: '16px',
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: 'rgba(239, 35, 60, 0.1)',
          border: '1px solid rgba(239, 35, 60, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ef233c',
          animation: 'pulse 1.5s infinite',
        }}>
          <Shield size={24} />
        </div>
        <p style={{ color: '#9ca3af', fontSize: '0.875rem', letterSpacing: '0.05em' }}>
          VERIFYING ADMINISTRATOR PRIVILEGES...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
}
