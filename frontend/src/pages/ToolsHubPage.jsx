import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  FileCheck2,
  Sparkles,
  Briefcase,
  GitBranch,
  Code2,
  Search,
  Compass,
  Mail,
  UserCheck,
  CheckCircle2,
  Percent,
  DollarSign,
  QrCode,
  Globe,
  Share2,
  Layout,
  Upload,
  ArrowRight,
} from 'lucide-react';
import LinkedinIcon from '../components/LinkedinIcon';

export default function ToolsHubPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const navigate = useNavigate();

  const categories = [
    { id: 'all', label: 'All Tools' },
    { id: 'resume', label: 'Resume' },
    { id: 'ai_writing', label: 'AI Writing' },
    { id: 'career', label: 'Career' },
    { id: 'documents', label: 'Documents' },
    { id: 'utilities', label: 'Utilities' },
  ];

  const tools = useMemo(
    () => [
      // Resume Category
      {
        id: 'ats-scanner',
        title: 'ATS Resume Checker',
        description:
          'Audit your resume against applicant tracking system standards with deterministic scoring, keyword density, and actionable gap analysis.',
        category: 'resume',
        icon: FileCheck2,
        badge: 'Deterministic Audit',
        path: '/ats-analyzer',
        actionLabel: 'Launch ATS Scanner',
      },
      {
        id: 'resume-builder',
        title: 'Resume Workspace & Builder',
        description:
          'Craft modern, ATS-ready resumes with live formatting, modular sections, and keyboard shortcuts.',
        category: 'resume',
        icon: FileText,
        badge: 'Core Builder',
        path: '/builder',
        actionLabel: 'Open Resume Builder',
      },
      {
        id: 'template-gallery',
        title: 'CV & Resume Template Gallery',
        description:
          'Browse curated, recruiter-approved templates including Modern, Classic, Minimal, and Executive layouts with live previews.',
        category: 'resume',
        icon: Layout,
        badge: 'Verified Layouts',
        path: '/templates',
        actionLabel: 'Browse Templates',
      },
      {
        id: 'resume-parser',
        title: 'AI Resume Parser',
        description:
          'Extract structured contact info, work history, education, and skills from uploaded PDF/DOCX files directly into an editable profile.',
        category: 'resume',
        icon: Upload,
        badge: 'AI Powered',
        path: '/ai-writing?tool=parser',
        actionLabel: 'Parse Document',
      },
      {
        id: 'bullet-improver',
        title: 'AI Bullet Improver',
        description:
          'Rewrite resume bullet points following the Google XYZ formula with active power verbs without fabricating unearned metrics.',
        category: 'resume',
        icon: Sparkles,
        badge: 'AI Powered',
        path: '/ai-writing?tool=bullet',
        actionLabel: 'Enhance Bullets',
      },

      // AI Writing Category
      {
        id: 'grammar-checker',
        title: 'Grammar & Proofreader',
        description:
          'Detect and fix typos, tense inconsistencies, passive phrasing, and punctuation flaws in your career documents with side-by-side diffs.',
        category: 'ai_writing',
        icon: CheckCircle2,
        badge: 'AI Powered',
        path: '/ai-writing?tool=grammar',
        actionLabel: 'Proofread Content',
      },
      {
        id: 'summary-generator',
        title: 'Professional Summary Generator',
        description:
          'Generate executive, metrics-driven, or concise summaries grounded entirely in your verified experience and target position.',
        category: 'ai_writing',
        icon: UserCheck,
        badge: 'AI Powered',
        path: '/ai-writing?tool=summary',
        actionLabel: 'Generate Summaries',
      },
      {
        id: 'cover-letter',
        title: 'Targeted Cover Letter Generator',
        description:
          'Craft customized, persuasive cover letters linking your verified achievements directly to the target requisition requirements.',
        category: 'ai_writing',
        icon: FileText,
        badge: 'AI Powered',
        path: '/ai-writing?tool=cover_letter',
        actionLabel: 'Draft Cover Letter',
      },
      {
        id: 'job-application-email',
        title: 'Job Application Email Drafts',
        description:
          'Generate high-open subject lines and professional email drafts for applications, cold outreach, recruiter follow-ups, and referrals.',
        category: 'ai_writing',
        icon: Mail,
        badge: 'AI Powered',
        path: '/ai-writing?tool=email',
        actionLabel: 'Draft Email',
      },
      {
        id: 'linkedin-optimizer',
        title: 'LinkedIn Profile Optimizer',
        description:
          'Optimize your LinkedIn headline, About narrative, and recruiter keyword searchability tailored to your target industry.',
        category: 'ai_writing',
        icon: LinkedinIcon,
        badge: 'AI Powered',
        path: '/ai-writing?tool=linkedin',
        actionLabel: 'Optimize Profile',
      },
      {
        id: 'bio-generator',
        title: 'Professional Bio Generator',
        description:
          'Create conference speaker bios, executive portfolio bios, and concise social media summaries in first or third person.',
        category: 'ai_writing',
        icon: UserCheck,
        badge: 'AI Powered',
        path: '/ai-writing?tool=bio',
        actionLabel: 'Generate Bios',
      },

      // Career Category
      {
        id: 'job-matcher',
        title: 'Job Description Matcher & Gap Analysis',
        description:
          'Compare your resume against any job posting to analyze qualification alignment, missing core skills, and targeted recommendations.',
        category: 'career',
        icon: Briefcase,
        badge: 'Smart Alignment',
        path: '/job-matcher',
        actionLabel: 'Match Job Description',
      },
      {
        id: 'career-roadmap',
        title: 'Personalized Career Roadmap',
        description:
          'Build milestone pathways from junior to principal roles with prerequisite sequencing, project recommendations, and verifiable goals.',
        category: 'career',
        icon: Compass,
        badge: 'Milestone Tracker',
        path: '/roadmap',
        actionLabel: 'Explore Career Path',
      },
      {
        id: 'interview-prep',
        title: 'Interview Practice & Feedback',
        description:
          'Practice technical, behavioral, and resume-based questions with instant AI scoring (1-10), strengths, and model STAR answers.',
        category: 'career',
        icon: Code2,
        badge: 'AI Practice',
        path: '/interview-prep',
        actionLabel: 'Practice Questions',
      },
      {
        id: 'github-analyzer',
        title: 'GitHub Portfolio Analyzer',
        description:
          'Analyze public repository frequency, tech stack depth, and real commit cadence against senior software engineering standards.',
        category: 'career',
        icon: GitBranch,
        badge: 'Live GitHub API',
        path: '/github-analyzer',
        actionLabel: 'Audit GitHub',
      },

      // Documents Category
      {
        id: 'public-website',
        title: 'Public Resume Website & Sharing',
        description:
          'Publish a personalized public resume website with explicit privacy toggles, custom slugs, and view tracking. Never auto-published.',
        category: 'documents',
        icon: Share2,
        badge: 'Privacy Protected',
        path: '/builder',
        actionLabel: 'Manage Sharing',
      },
      {
        id: 'email-extractor',
        title: 'Document Email Extractor',
        description:
          'Extract, validate, and deduplicate all RFC-compliant email addresses from user-provided files or pasted recruiter text.',
        category: 'documents',
        icon: Mail,
        badge: 'Utility',
        path: '/utilities?tool=emails',
        actionLabel: 'Extract Emails',
      },

      // Utilities Category
      {
        id: 'qr-code-gen',
        title: 'QR Code Generator',
        description:
          'Create high-resolution QR codes for your public resume URL, portfolio, LinkedIn, or contact card with custom styles and download.',
        category: 'utilities',
        icon: QrCode,
        badge: 'Instant Utility',
        path: '/utilities?tool=qrcode',
        actionLabel: 'Generate QR Code',
      },
      {
        id: 'percentage-calculator',
        title: 'Percentage & Metrics Calculator',
        description:
          'Calculate quantifiable bullet metrics: percentage improvements, completion rates, efficiency gains, and GPA conversions.',
        category: 'utilities',
        icon: Percent,
        badge: 'Precision Math',
        path: '/utilities?tool=percentage',
        actionLabel: 'Calculate Metrics',
      },
      {
        id: 'salary-converter',
        title: 'Salary Conversion Calculator',
        description:
          'Convert hourly, weekly, monthly, and annual compensation with customizable overtime, hours per week, and jurisdictional context.',
        category: 'utilities',
        icon: DollarSign,
        badge: 'Gross Math',
        path: '/utilities?tool=salary',
        actionLabel: 'Convert Compensation',
      },
      {
        id: 'webpage-inspector',
        title: 'Safe Webpage Inspector',
        description:
          'Inspect job listings and employer domains safely with strict SSRF protection, private IP blocking, and content readability summaries.',
        category: 'utilities',
        icon: Globe,
        badge: 'SSRF Protected',
        path: '/utilities?tool=url',
        actionLabel: 'Inspect Webpage',
      },
    ],
    []
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchesCategory =
        selectedCategory === 'all' || tool.category === selectedCategory;
      const matchesQuery =
        !q ||
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.badge.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [tools, searchQuery, selectedCategory]);

  return (
    <div className="tools-hub-page">
      <div className="tools-hub-container">
        {/* Header Hero */}
        <div className="tools-hub-header">
          <div className="tools-badge-chip">
            <Sparkles size={14} className="badge-sparkle-icon" />
            <span>ResumeZ AI Platform Suite</span>
          </div>
          <h1 className="tools-hub-title">Career Intelligence &amp; AI Tools</h1>
          <p className="tools-hub-subtitle">
            Explore 18+ high-precision AI writing assistants, verified document scanners, career
            planners, and utilities built for engineers and tech leaders.
          </p>

          {/* Search Input Bar */}
          <div className="tools-search-box-wrapper">
            <Search size={18} className="tools-search-icon" />
            <input
              type="text"
              className="tools-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools by title, keyword, or purpose (e.g., 'bullet', 'salary', 'ATS')..."
              aria-label="Search tools"
            />
            {searchQuery && (
              <button
                type="button"
                className="tools-search-clear"
                onClick={() => setSearchQuery('')}
                title="Clear search"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="tools-category-nav" role="tablist">
            {categories.map((cat) => {
              const count =
                cat.id === 'all'
                  ? tools.length
                  : tools.filter((t) => t.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.id}
                  className={`tools-category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <span>{cat.label}</span>
                  <span className="category-count-chip">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Counter */}
        <div className="tools-results-meta">
          <span>
            Showing <strong>{filteredTools.length}</strong> of {tools.length} platform tools
          </span>
          {searchQuery && (
            <span className="search-query-tag">Filtering by &quot;{searchQuery}&quot;</span>
          )}
        </div>

        {/* Tools Cards Grid */}
        {filteredTools.length > 0 ? (
          <div className="tools-grid">
            {filteredTools.map((tool) => {
              const IconComponent = tool.icon;
              return (
                <div
                  key={tool.id}
                  className="tool-card"
                  onClick={() => navigate(tool.path)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') navigate(tool.path);
                  }}
                  aria-label={tool.title}
                >
                  <div className="tool-card-top">
                    <div className="tool-icon-box">
                      <IconComponent size={22} />
                    </div>
                    <span className="tool-badge">{tool.badge}</span>
                  </div>

                  <h3 className="tool-card-title">{tool.title}</h3>
                  <p className="tool-card-description">{tool.description}</p>

                  <div className="tool-card-footer">
                    <span className="tool-action-text">{tool.actionLabel}</span>
                    <ArrowRight size={16} className="tool-action-arrow" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="tools-empty-state" role="status">
            <Search size={40} className="empty-icon" />
            <h3>No matching tools found</h3>
            <p>
              We couldn&apos;t find any tools matching &quot;{searchQuery}&quot;. Try adjusting your search
              term or select another category.
            </p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
