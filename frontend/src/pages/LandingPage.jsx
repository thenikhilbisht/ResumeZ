import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  ArrowRight,
  FileText,
  Zap,
  Shield,
  ChevronDown,
  Layers,
  Award,
} from 'lucide-react';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('experience');
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: 'Are ResumeZ AI resumes ATS-friendly?',
      a: 'Yes. Every template is architected specifically with clean semantic structure, standard headings, and machine-readable text hierarchies that parse flawlessly across Greenhouse, Lever, Workday, and Taleo.',
    },
    {
      q: 'How are ResumeZ AI templates optimized for ATS?',
      a: 'Every template is architected specifically with clean semantic structure, standard headings, and machine-readable text hierarchies that parse flawlessly across Greenhouse, Lever, Workday, and Taleo.',
    },
    {
      q: 'Can I create and manage multiple resumes?',
      a: 'Absolutely. The user dashboard allows you to create, clone, rename, and manage tailored resumes for different positions or industries.',
    },
    {
      q: 'Is my personal information and career data private?',
      a: 'Yes. All accounts use Argon2 password hashing and user-isolated database ownership. Your career data is never shared or sold.',
    },
  ];

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-glow-sphere" />
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={14} className="badge-sparkle" />
            <span>Next-Generation Career Platform</span>
          </div>

          <h1 className="hero-title">
            Your skills. Your story. <br />
            <span className="text-gradient">Engineered to stand out.</span>
          </h1>

          <p className="hero-subtitle">
            Build clean, executive-ready resumes optimized for modern Applicant Tracking
            Systems. Choose from curated executive templates, edit with real-time live preview,
            and export pixel-perfect A4 PDFs.
          </p>

          <div className="hero-cta-group">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="btn btn-primary btn-lg"
            >
              <span>{isAuthenticated ? 'Go to Dashboard' : 'Build Your Resume Free'}</span>
              <ArrowRight size={18} />
            </Link>
            <a href="#templates" className="btn btn-secondary btn-lg">
              Explore Templates
            </a>
          </div>

          <div className="hero-social-proof">
            <div className="avatar-cluster">
              <span className="avatar">JD</span>
              <span className="avatar">SA</span>
              <span className="avatar">RK</span>
              <span className="avatar">MC</span>
            </div>
            <div className="proof-text">
              <strong>Engineered for professionals</strong>
              <span>Students, senior engineers & executives</span>
            </div>
          </div>
        </div>

        {/* Live Interactive Product Preview */}
        <div className="product-preview-wrapper">
          <div className="preview-window">
            <div className="window-header">
              <div className="window-controls">
                <span className="ctrl" />
                <span className="ctrl" />
                <span className="ctrl" />
              </div>
              <div className="window-tabs">
                <button
                  type="button"
                  className={`window-tab ${activeTab === 'experience' ? 'active' : ''}`}
                  onClick={() => setActiveTab('experience')}
                >
                  Experience
                </button>
                <button
                  type="button"
                  className={`window-tab ${activeTab === 'skills' ? 'active' : ''}`}
                  onClick={() => setActiveTab('skills')}
                >
                  Skills
                </button>
                <button
                  type="button"
                  className={`window-tab ${activeTab === 'ai' ? 'active' : ''}`}
                  onClick={() => setActiveTab('ai')}
                >
                  Impact Bullets
                </button>
              </div>
              <span className="preview-badge">Live Preview</span>
            </div>

            <div className="window-body">
              {activeTab === 'experience' && (
                <div className="preview-pane">
                  <div className="preview-card-header">
                    <div>
                      <h4>Senior Software Engineer</h4>
                      <p className="subtle-meta">NextTech Dynamics • 2023 — Present</p>
                    </div>
                    <span className="status-tag">Live Preview</span>
                  </div>
                  <ul className="preview-bullet-list">
                    <li>
                      Architected event-driven microservices using FastAPI and Kafka, reducing
                      latency by 42%.
                    </li>
                    <li>
                      Spearheaded CI/CD automation pipeline shortening deployment cycles from 2 days
                      to 15 minutes.
                    </li>
                    <li>
                      Mentored team of 6 engineers on cloud best practices and automated testing.
                    </li>
                  </ul>
                </div>
              )}

              {activeTab === 'skills' && (
                <div className="preview-pane">
                  <h4>Structured Competency Matrix</h4>
                  <p className="subtle-meta">Grouped for optimal ATS keyword parsing</p>
                  <div className="skill-chip-group">
                    <span className="skill-chip primary">Python / FastAPI</span>
                    <span className="skill-chip primary">PostgreSQL</span>
                    <span className="skill-chip primary">React 19 / Vite</span>
                    <span className="skill-chip">Docker</span>
                    <span className="skill-chip">Kubernetes</span>
                    <span className="skill-chip">REST & GraphQL</span>
                    <span className="skill-chip">Tailwind / Vanilla CSS</span>
                    <span className="skill-chip">CI/CD Pipelines</span>
                  </div>
                </div>
              )}

              {activeTab === 'ai' && (
                <div className="preview-pane">
                  <div className="ai-comparison-card">
                    <div className="comparison-before">
                      <span className="label-bad">Original Bullet</span>
                      <p>"Helped team build website features and fixed database bugs."</p>
                    </div>
                    <div className="comparison-arrow">
                      <Sparkles size={16} />
                      <span>Quantified Action Verbs</span>
                    </div>
                    <div className="comparison-after">
                      <span className="label-good">High-Impact Bullet</span>
                      <p>
                        "Engineered 14 responsive core features and optimized SQL indexing, boosting
                        application query performance by 35%."
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="features-section" id="features">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">THE TOOLKIT</span>
            <h2 className="section-title">Built with intention. No fluff.</h2>
            <p className="section-subtitle">
              Every tool and layout is structured to get your resume read by recruiters and hiring
              managers.
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Sparkles size={24} />
              </div>
              <h3>Impact-Driven Structure</h3>
              <p>
                Format work experience, education, projects, and competencies with field-tested
                hierarchy designed for maximum recruiter impact.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <FileText size={24} />
              </div>
              <h3>ATS-Optimized Formatting</h3>
              <p>
                Strict typography hierarchies and clean layouts that parsing robots and human hiring
                managers easily digest.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Layers size={24} />
              </div>
              <h3>Multi-Resume Workspace</h3>
              <p>
                Easily clone and maintain tailored versions of your resume for software engineering,
                product management, or leadership.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Zap size={24} />
              </div>
              <h3>Instant Real-Time Preview</h3>
              <p>
                See your edits update instantly in professional layout templates with customizable
                color accents and section order.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Shield size={24} />
              </div>
              <h3>Zero Tracking & Full Privacy</h3>
              <p>
                Your resume data belongs to you. Built on Argon2 encryption and isolated database
                ownership guarantees.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Award size={24} />
              </div>
              <h3>Pixel-Perfect PDF Export</h3>
              <p>
                Download clean, professional vector PDFs ready for job application portals without
                weird margins or broken line breaks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Templates Showcase */}
      <section className="templates-section" id="templates">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">DESIGNS</span>
            <h2 className="section-title">Curated Professional Templates</h2>
            <p className="section-subtitle">
              Choose from battle-tested layouts designed for maximum readability across various
              career paths.
            </p>
          </div>

          <div className="templates-grid">
            <div className="template-card">
              <div className="template-preview-frame modern">
                <div className="template-mock-header" />
                <div className="template-mock-body">
                  <div className="mock-sidebar" />
                  <div className="mock-main" />
                </div>
              </div>
              <div className="template-card-info">
                <h4>Modern Executive</h4>
                <p>Two-column structure highlighting technical skills and key metrics.</p>
                <span className="template-tag">Popular for Tech</span>
              </div>
            </div>

            <div className="template-card">
              <div className="template-preview-frame classic">
                <div className="template-mock-header center" />
                <div className="template-mock-body full">
                  <div className="mock-line" />
                  <div className="mock-line" />
                  <div className="mock-line" />
                </div>
              </div>
              <div className="template-card-info">
                <h4>Classic Serif</h4>
                <p>Timeless, dignified layout tailored for finance, law, and consulting.</p>
                <span className="template-tag">ATS Gold Standard</span>
              </div>
            </div>

            <div className="template-card">
              <div className="template-preview-frame minimal">
                <div className="template-mock-header left" />
                <div className="template-mock-body full">
                  <div className="mock-block" />
                  <div className="mock-block" />
                </div>
              </div>
              <div className="template-card-info">
                <h4>Clean Minimalist</h4>
                <p>Generous whitespace, ultra-focused typography for designers and developers.</p>
                <span className="template-tag">High Readability</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="workflow-section" id="how-it-works">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">STEP-BY-STEP</span>
            <h2 className="section-title">From zero to applied in 10 minutes</h2>
          </div>

          <div className="workflow-steps">
            <div className="workflow-step">
              <div className="step-num">01</div>
              <h4>Input Your Career Milestones</h4>
              <p>Add your previous roles, education, key projects, and technical skills.</p>
            </div>
            <div className="workflow-step">
              <div className="step-num">02</div>
              <h4>Tailor with Executive Templates</h4>
              <p>Select your favorite template layout and preview edits dynamically in real time.</p>
            </div>
            <div className="workflow-step">
              <div className="step-num">03</div>
              <h4>Export &amp; Apply Confidently</h4>
              <p>Select your favorite template and export a clean vector PDF ready for upload.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="faq-section" id="faq">
        <div className="section-container">
          <div className="section-header">
            <span className="section-eyebrow">QUESTIONS &amp; ANSWERS</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
          </div>

          <div className="faq-list">
            {faqs.map((faq, index) => (
              <div
                key={faq.q}
                className={`faq-item ${openFaq === index ? 'open' : ''}`}
                onClick={() => toggleFaq(index)}
              >
                <div className="faq-question">
                  <span>{faq.q}</span>
                  <ChevronDown size={18} className="faq-chevron" />
                </div>
                {openFaq === index && (
                  <div className="faq-answer">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="cta-banner-section">
        <div className="section-container">
          <div className="cta-card">
            <div className="cta-glow" />
            <h2>Ready to make your next career move count?</h2>
            <p>
              Join thousands of job seekers presenting their accomplishments with clarity and impact.
            </p>
            <div className="cta-action-row">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn btn-primary btn-lg"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}</span>
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
