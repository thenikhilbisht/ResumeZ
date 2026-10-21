import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileQuestion, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="not-found-page">
      <div className="not-found-card">
        <div className="not-found-icon">
          <FileQuestion size={48} />
        </div>
        <span className="not-found-code">404</span>
        <h1>Page not found</h1>
        <p>The page you are looking for doesn't exist or may have been moved.</p>
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="btn btn-primary">
          <ArrowLeft size={16} />
          <span>{isAuthenticated ? 'Return to Dashboard' : 'Return to Home'}</span>
        </Link>
      </div>
    </div>
  );
}
