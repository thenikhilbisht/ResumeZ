import { Link } from 'react-router-dom';
import ProductNav from '../components/ProductNav';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';

export default function ModulePlaceholderPage({
  title,
  subtitle,
  features = [],
  moduleIcon: ModuleIcon,
}) {
  return (
    <div className="module-placeholder-page">
      <ProductNav />

      <div className="module-placeholder-container" style={{ marginTop: '32px' }}>
        <div className="placeholder-top-bar">
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            <ArrowLeft size={16} />
            <span>Back to Overview</span>
          </Link>
          <span className="placeholder-badge">Upcoming Feature</span>
        </div>

        <div className="placeholder-card">
          <div className="placeholder-header">
            {ModuleIcon && (
              <div className="brand-logo-mark centered">
                <ModuleIcon size={22} />
              </div>
            )}
            <h2>{title}</h2>
            <p className="dashboard-subtitle">{subtitle}</p>
          </div>

          <div className="stage-notice-banner">
            <Clock size={20} />
            <div>
              <h4>Feature in Development</h4>
              <p>
                This module is currently in active development for the ResumeZ AI platform.
                The navigation architecture and workflows are established, and interactive capabilities
                will be deployed in an upcoming release.
              </p>
            </div>
          </div>

          <div className="upcoming-features-grid">
            {features.map((feat, idx) => (
              <div key={idx} className="feature-preview-box">
                <CheckCircle2 size={16} />
                <span>{feat}</span>
              </div>
            ))}
          </div>

          <div className="placeholder-actions">
            <Link to="/dashboard" className="btn btn-secondary">
              Return to Overview
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
