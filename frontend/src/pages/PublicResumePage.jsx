import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import ResumePreview from '../components/editor/ResumePreview';
import {
  FileText,
  Printer,
  Eye,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export default function PublicResumePage() {
  const { slug } = useParams();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    async function fetchPublic() {
      if (!slug) {
        setError('No public resume identifier specified.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');
        const data = await api.resumes.getPublic(slug);
        if (!ignore) {
          setResume(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.message ||
              'This resume is currently private or does not exist. Public sharing can only be enabled explicitly by the owner.'
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchPublic();
    return () => {
      ignore = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="public-resume-loading-screen">
        <div className="spinner" />
        <p>Loading published resume profile...</p>
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="public-resume-error-page">
        <div className="error-card">
          <AlertCircle size={44} className="text-ai-red" />
          <h2>Resume Not Available</h2>
          <p>{error}</p>
          <div className="actions-row">
            <Link to="/" className="btn btn-primary">
              <span>Visit ResumeZ AI</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="public-resume-page">
      {/* Floating Action Header (Hidden in Print) */}
      <header className="public-top-bar hide-print">
        <div className="bar-container">
          <Link to="/" className="brand-link">
            <div className="brand-logo-mark">
              <FileText size={16} />
            </div>
            <span className="brand-name">
              ResumeZ <span className="brand-ai">AI</span>
            </span>
          </Link>

          <div className="center-info">
            <span className="resume-public-title">{resume.title}</span>
            {resume.target_job && (
              <span className="resume-target-chip">{resume.target_job}</span>
            )}
            <span className="views-chip">
              <Eye size={12} />
              <span>{resume.view_count || 1} views</span>
            </span>
          </div>

          <div className="right-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handlePrint}
              title="Print or Export A4 PDF"
            >
              <Printer size={14} />
              <span>Save as PDF</span>
            </button>
            <Link to="/register" className="btn btn-primary btn-sm">
              <span>Create Your Resume</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Resume Sheet */}
      <main className="public-resume-content">
        <div className="resume-paper-wrapper">
          <ResumePreview
            resumeData={resume.resume_data || {}}
            template={resume.resume_data?.template || 'modern'}
            zoom={1}
          />
        </div>
      </main>

      {/* Privacy Notice Footer */}
      <footer className="public-footer hide-print">
        <div className="footer-inner">
          <div className="privacy-badge">
            <ShieldCheck size={14} className="text-success" />
            <span>
              Explicitly published by owner. The owner can revoke public access at any time in their
              privacy settings.
            </span>
          </div>
          <p className="copyright-text">
            Powered by <strong>ResumeZ AI</strong> &bull; Professional Resume Intelligence
          </p>
        </div>
      </footer>
    </div>
  );
}
