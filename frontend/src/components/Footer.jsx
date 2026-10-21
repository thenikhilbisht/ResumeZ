import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer-wrapper">
      <div className="footer-container">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="brand-logo-mark">
              <FileText size={16} />
            </div>
            <span className="brand-name">
              ResumeZ <span className="brand-ai">AI</span>
            </span>
            <p className="footer-tagline">
              Craft executive, ATS-optimized resumes and accelerate your career with AI intelligence.
            </p>
          </div>

          <div className="footer-links-grid">
            <div className="footer-col">
              <h4>Product</h4>
              <a href="/#features">Features</a>
              <a href="/#templates">Templates</a>
              <a href="/#how-it-works">How It Works</a>
              <a href="/#faq">FAQ</a>
            </div>
            <div className="footer-col">
              <h4>Account</h4>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/dashboard">Dashboard</Link>
            </div>
            <div className="footer-col">
              <h4>Platform</h4>
              <span>FastAPI Backend</span>
              <span>PostgreSQL Database</span>
              <span>Red-Noir Design System</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} ResumeZ AI. All rights reserved.</p>
          <div className="footer-bottom-links">
            <span>Privacy Focused</span>
            <span className="separator">•</span>
            <span>Argon2 Security</span>
            <span className="separator">•</span>
            <span>Zero Tracking</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
