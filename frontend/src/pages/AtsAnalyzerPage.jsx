import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import {
  FileCheck2,
  UploadCloud,
  FileText,
  AlertCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RefreshCw,
  Zap,
  Target,
  Layers,
  Award,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Printer,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Sparkles,
  Bot,
} from 'lucide-react';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const SAMPLE_JOB_DESCRIPTIONS = [
  {
    title: 'Senior Full Stack Engineer',
    text: `We are looking for a Senior Full Stack Engineer experienced with Python, FastAPI, React, TypeScript, and PostgreSQL. 
Requirements:
- 5+ years building and deploying scalable web services and RESTful APIs.
- Strong proficiency in Python, modern JavaScript/TypeScript, and React.
- Solid experience with relational databases (PostgreSQL, MySQL) and database migration tools.
- Hands-on experience with Docker, Kubernetes, CI/CD pipelines, and cloud infrastructure (AWS or GCP).
- Proven track record of optimizing application performance, latency, and throughput.
- Excellent communication skills, agile teamwork, and mentoring junior developers.`,
  },
  {
    title: 'DevOps / Cloud Platform Engineer',
    text: `Seeking a skilled DevOps / Cloud Engineer to architect secure, highly available infrastructure.
Key Qualifications:
- Expertise in AWS, Terraform, Kubernetes, Docker, and Linux server administration.
- Proven experience automating CI/CD pipelines with GitHub Actions or GitLab CI.
- Strong background in Python or Bash scripting for operational automation.
- Deep understanding of microservices architecture, monitoring tools (Prometheus, Grafana), and disaster recovery.
- Commitment to infrastructure as code, security compliance, and zero-downtime deployments.`,
  },
];

export default function AtsAnalyzerPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Input states
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'saved'
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileDragActive, setFileDragActive] = useState(false);
  const [jobDescription, setJobDescription] = useState('');

  // Saved resumes list
  const [savedResumes, setSavedResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [loadingResumes, setLoadingResumes] = useState(true);

  // Analysis process states
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // UI view controls
  const [keywordFilter, setKeywordFilter] = useState('all'); // 'all' | 'matched' | 'missing'
  const [activeEvidence, setActiveEvidence] = useState(null);
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    categories: true,
    keywords: true,
    suggestions: true,
    examples: true,
    aiCopilot: true,
  });

  // Gemini AI Assistant states
  const [aiStatus, setAiStatus] = useState({ available: false, model: '', message: '' });
  const [aiJobFit, setAiJobFit] = useState(null);
  const [loadingAiJobFit, setLoadingAiJobFit] = useState(false);
  const [aiJobFitError, setAiJobFitError] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [loadingAiSuggestions, setLoadingAiSuggestions] = useState(false);
  const [aiSuggestionsError, setAiSuggestionsError] = useState('');

  const queryResumeId = searchParams.get('resumeId');

  // Load saved resumes and Gemini AI status on mount
  useEffect(() => {
    let ignore = false;
    api.resumes
      .list()
      .then((data) => {
        if (!ignore && Array.isArray(data)) {
          setSavedResumes(data);
          if (queryResumeId) {
            const found = data.find((r) => String(r.id) === String(queryResumeId));
            if (found) {
              setActiveTab('saved');
              setSelectedResumeId(found.id);
              if (found.target_job) {
                setJobDescription((prev) => prev || `Target Role: ${found.target_job}`);
              }
            }
          }
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch user resumes:', err);
      })
      .finally(() => {
        if (!ignore) setLoadingResumes(false);
      });

    // Check Gemini AI availability
    api.ai
      .status()
      .then((status) => {
        if (!ignore && status) {
          setAiStatus(status);
        }
      })
      .catch((err) => {
        console.warn('Failed to fetch AI status:', err);
      });

    return () => {
      ignore = true;
    };
  }, [queryResumeId]);

  // Stepped progress simulation during active analysis
  useEffect(() => {
    let timer;
    if (analyzing) {
      const steps = [
        'Validating document format and MIME signature...',
        'Extracting readable text in-memory safely...',
        'Evaluating 5-pillar deterministic ATS rubric...',
        'Extracting job keywords and qualification alignment...',
        'Generating actionable rewrite recommendations...',
      ];

      let current = 0;
      timer = setInterval(() => {
        current = (current + 1) % steps.length;
        setAnalysisStep(current);
      }, 700);
    }
    return () => clearInterval(timer);
  }, [analyzing]);

  // File validation and handling
  const handleFileSelect = (file) => {
    setErrorMessage('');
    if (!file) return;

    const validExtensions = ['.pdf', '.docx'];
    const fileName = file.name.toLowerCase();
    const hasValidExt = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!hasValidExt) {
      setErrorMessage(
        'Unsupported file format. Please upload a standard .pdf or .docx resume.'
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setErrorMessage(
        `File is too large (${sizeMb} MB). Maximum allowed resume size is 5.0 MB.`
      );
      return;
    }

    setSelectedFile(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setFileDragActive(true);
    } else if (e.type === 'dragleave') {
      setFileDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFileDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  // Perform Analysis
  const handleAnalyze = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    if (activeTab === 'upload') {
      if (!selectedFile) {
        setErrorMessage('Please select a PDF or DOCX file to analyze.');
        return;
      }
    } else {
      if (!selectedResumeId) {
        setErrorMessage('Please select an existing resume from your dashboard.');
        return;
      }
    }

    setAnalysisStep(0);
    setAnalyzing(true);
    try {
      let result;
      if (activeTab === 'upload') {
        result = await api.analysis.scanAndAnalyze(selectedFile, jobDescription);
      } else {
        result = await api.analysis.score({
          resume_id: Number(selectedResumeId),
          job_description: jobDescription.trim() || undefined,
        });
      }
      setAnalysisResult(result);
    } catch (err) {
      setErrorMessage(
        err.message || 'ATS analysis failed. Please verify the document and retry.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  // Reset to scan another document
  const handleReset = () => {
    setAnalysisResult(null);
    setErrorMessage('');
    setSelectedFile(null);
    setAiJobFit(null);
    setAiJobFitError('');
    setAiSuggestions(null);
    setAiSuggestionsError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Run Gemini AI Grounded Job-Fit Assessment
  const handleRunAiJobFit = async () => {
    if (!jobDescription || jobDescription.trim().length < 20) {
      setAiJobFitError('Please provide a job description (at least 20 characters) to analyze job-fit.');
      return;
    }
    setLoadingAiJobFit(true);
    setAiJobFitError('');
    try {
      const payload =
        activeTab === 'saved' && selectedResumeId
          ? { resume_id: Number(selectedResumeId), job_description: jobDescription.trim() }
          : { resume_text: analysisResult?.resume_text || '', job_description: jobDescription.trim() };
      const res = await api.ai.jobFit(payload);
      setAiJobFit(res);
    } catch (err) {
      setAiJobFitError(err.message || 'AI job-fit analysis failed. Please verify AI configuration.');
    } finally {
      setLoadingAiJobFit(false);
    }
  };

  // Run AI Grounded Improvement Suggestions
  const handleRunAiSuggestions = async () => {
    setLoadingAiSuggestions(true);
    setAiSuggestionsError('');
    try {
      const payload =
        activeTab === 'saved' && selectedResumeId
          ? {
              resume_id: Number(selectedResumeId),
              job_description: jobDescription.trim() || undefined,
            }
          : {
              resume_text: analysisResult?.resume_text || '',
              job_description: jobDescription.trim() || undefined,
            };
      const res = await api.ai.suggestions(payload);
      setAiSuggestions(res);
    } catch (err) {
      setAiSuggestionsError(err.message || 'AI suggestions generation failed. Please verify AI configuration.');
    } finally {
      setLoadingAiSuggestions(false);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const getScoreColor = (score) => {
    if (score >= 85) return 'var(--color-success, #10b981)';
    if (score >= 70) return 'var(--color-primary, #6366f1)';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getRatingBadgeClass = (score) => {
    if (score >= 85) return 'rating-badge-excellent';
    if (score >= 70) return 'rating-badge-good';
    if (score >= 50) return 'rating-badge-moderate';
    return 'rating-badge-needs-work';
  };

  const analysisSteps = [
    'Validating document format and MIME signature...',
    'Extracting readable text in-memory safely...',
    'Evaluating 5-pillar deterministic ATS rubric...',
    'Extracting job keywords and qualification alignment...',
    'Generating actionable rewrite recommendations...',
  ];

  return (
    <div className="ats-analyzer-root">
      <div className="ats-analyzer-container">
        {/* Header Section */}
        <header className="ats-header">
          <div className="ats-header-badge">
            <ShieldCheck size={14} />
            <span>Deterministic Rubric & Keyword Alignment</span>
          </div>
          <h1 className="ats-title">Resume Scanner & ATS Compatibility Analyzer</h1>
          <p className="ats-subtitle">
            Upload your PDF or DOCX resume, or select a saved version to evaluate against real ATS
            screening factors with clear, transparent scoring.
          </p>
        </header>

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="ats-alert ats-alert-error" role="alert">
            <AlertCircle size={18} className="ats-alert-icon" />
            <div className="ats-alert-content">
              <strong>Analysis Alert:</strong> {errorMessage}
            </div>
            <button
              type="button"
              className="ats-alert-dismiss"
              onClick={() => setErrorMessage('')}
            >
              ×
            </button>
          </div>
        )}

        {/* State 1: Input / Form View */}
        {!analysisResult && (
          <div className="ats-input-layout">
            <div className="ats-input-card">
              <div className="ats-tabs-header">
                <button
                  type="button"
                  className={`ats-tab-btn ${activeTab === 'upload' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('upload');
                    setErrorMessage('');
                  }}
                >
                  <UploadCloud size={16} />
                  <span>Upload Document (.pdf, .docx)</span>
                </button>
                <button
                  type="button"
                  className={`ats-tab-btn ${activeTab === 'saved' ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab('saved');
                    setErrorMessage('');
                  }}
                >
                  <FileText size={16} />
                  <span>Select from Saved Resumes</span>
                </button>
              </div>

              <div className="ats-tab-body">
                {activeTab === 'upload' ? (
                  <div
                    className={`ats-dropzone ${fileDragActive ? 'drag-active' : ''} ${
                      selectedFile ? 'has-file' : ''
                    }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileSelect(e.target.files[0]);
                        }
                      }}
                    />

                    {selectedFile ? (
                      <div className="ats-selected-file-info" onClick={(e) => e.stopPropagation()}>
                        <div className="file-icon-badge">
                          <FileText size={28} />
                        </div>
                        <div className="file-details">
                          <span className="file-name">{selectedFile.name}</span>
                          <span className="file-meta">
                            {(selectedFile.size / 1024).toFixed(1)} KB •{' '}
                            {selectedFile.name.endsWith('.pdf') ? 'PDF Document' : 'DOCX Document'}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="file-remove-btn"
                          onClick={() => {
                            setSelectedFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          title="Remove file"
                        >
                          <XCircle size={18} />
                        </button>
                      </div>
                    ) : (
                      <div className="ats-dropzone-prompt">
                        <div className="dropzone-icon-circle">
                          <UploadCloud size={32} />
                        </div>
                        <h3>Drop your resume here, or browse files</h3>
                        <p>Supports standard PDF and DOCX files up to 5 MB</p>
                        <span className="btn btn-outline btn-sm">Browse Computer</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="ats-saved-selector">
                    <label htmlFor="saved-resume-select" className="form-label">
                      Choose a Resume from your Dashboard
                    </label>
                    {loadingResumes ? (
                      <div className="ats-loading-pills">
                        <RefreshCw size={16} className="spin" />
                        <span>Loading your resumes...</span>
                      </div>
                    ) : savedResumes.length === 0 ? (
                      <div className="ats-empty-saved-box">
                        <p>No saved resumes found in your account.</p>
                        <Link to="/builder" className="btn btn-primary btn-sm">
                          Create Your First Resume
                        </Link>
                      </div>
                    ) : (
                      <select
                        id="saved-resume-select"
                        className="form-select ats-select"
                        value={selectedResumeId}
                        onChange={(e) => setSelectedResumeId(e.target.value)}
                      >
                        <option value="">-- Choose a resume to analyze --</option>
                        {savedResumes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title} {r.target_job ? `(${r.target_job})` : ''} — Updated{' '}
                            {new Date(r.updated_at).toLocaleDateString()}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Job Description Optional Input */}
                <div className="ats-jd-card">
                  <div className="ats-jd-header">
                    <div>
                      <label htmlFor="job-description-input" className="form-label">
                        Target Job Description (Optional but Recommended)
                      </label>
                      <p className="form-hint">
                        Paste the full role description to calculate keyword match density, identify
                        missing requirements, and receive targeted alignment suggestions.
                      </p>
                    </div>
                    <div className="sample-jd-dropdown">
                      <span className="sample-label">Fill with sample:</span>
                      {SAMPLE_JOB_DESCRIPTIONS.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="sample-btn"
                          onClick={() => setJobDescription(s.text)}
                        >
                          {s.title}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    id="job-description-input"
                    className="ats-textarea"
                    rows={6}
                    placeholder="Paste job description requirements, responsibilities, or role specifications here..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                  />
                  {jobDescription.trim() && (
                    <div className="ats-jd-actions">
                      <span className="text-muted text-xs">
                        {jobDescription.trim().split(/\s+/).length} words detected
                      </span>
                      <button
                        type="button"
                        className="btn-link text-xs"
                        onClick={() => setJobDescription('')}
                      >
                        Clear Description
                      </button>
                    </div>
                  )}
                </div>

                {/* Primary Scan Action */}
                <div className="ats-action-row">
                  <button
                    type="button"
                    className="btn btn-primary ats-scan-btn"
                    disabled={
                      analyzing ||
                      (activeTab === 'upload' && !selectedFile) ||
                      (activeTab === 'saved' && !selectedResumeId)
                    }
                    onClick={handleAnalyze}
                  >
                    {analyzing ? (
                      <>
                        <RefreshCw size={18} className="spin" />
                        <span>Analyzing Resume & Rubric Signals...</span>
                      </>
                    ) : (
                      <>
                        <Zap size={18} />
                        <span>Run Full ATS Analysis</span>
                      </>
                    )}
                  </button>

                  <div className="ats-privacy-guarantee">
                    <ShieldCheck size={14} />
                    <span>In-memory processing only. We never save raw resume text to disk.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Rubric Info Sidebar */}
            <aside className="ats-rubric-sidebar">
              <div className="sidebar-card">
                <div className="sidebar-header">
                  <BookOpen size={16} />
                  <h3>100-Point Baseline Rubric</h3>
                </div>
                <p className="sidebar-intro">
                  Every resume is deterministically scored against our documented 5-category
                  standard:
                </p>

                <ul className="rubric-category-list">
                  <li>
                    <span className="rubric-cat-name">Contact Information</span>
                    <span className="rubric-cat-weight">15 pts</span>
                  </li>
                  <li>
                    <span className="rubric-cat-name">Section Completeness</span>
                    <span className="rubric-cat-weight">25 pts</span>
                  </li>
                  <li>
                    <span className="rubric-cat-name">Measurable Impact & Verbs</span>
                    <span className="rubric-cat-weight">25 pts</span>
                  </li>
                  <li>
                    <span className="rubric-cat-name">Readability & Scannability</span>
                    <span className="rubric-cat-weight">15 pts</span>
                  </li>
                  <li>
                    <span className="rubric-cat-name">Job Relevance & Keywords</span>
                    <span className="rubric-cat-weight">20 pts</span>
                  </li>
                </ul>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-full"
                  onClick={() => setRubricModalOpen(true)}
                >
                  <HelpCircle size={14} />
                  <span>View Full Scoring Rubric Details</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* State 2: Active Analyzing / Scanning Overlay */}
        {analyzing && (
          <div className="ats-loading-overlay">
            <div className="ats-loading-card">
              <div className="pulse-radar">
                <FileCheck2 size={40} className="pulse-icon" />
              </div>
              <h2>Analyzing Resume Compatibility</h2>
              <p className="loading-step-text">{analysisSteps[analysisStep]}</p>
              <div className="loading-progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${((analysisStep + 1) / analysisSteps.length) * 100}%` }}
                />
              </div>
              <span className="loading-badge">Deterministic Evaluation Engine</span>
            </div>
          </div>
        )}

        {/* State 3: Analysis Results View */}
        {analysisResult && !analyzing && (
          <div className="ats-results-view">
            {/* Top Results Action Bar */}
            <div className="results-top-bar">
              <div className="results-title-group">
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
                  ← Scan Another Document
                </button>
                <div className="results-file-badge">
                  <FileText size={15} />
                  <span>{analysisResult.filename || 'Uploaded Resume'}</span>
                </div>
              </div>

              <div className="results-actions">
                {activeTab === 'saved' && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => navigate(`/editor/${selectedResumeId}`)}
                  >
                    Open in Resume Builder
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer size={15} />
                  <span>Print Report</span>
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleAnalyze}>
                  <RefreshCw size={15} />
                  <span>Re-analyze</span>
                </button>
              </div>
            </div>

            {/* Hero Score Card */}
            <section className="score-hero-card">
              <div className="score-gauge-col">
                <div
                  className="score-circle"
                  style={{
                    borderColor: getScoreColor(analysisResult.overall_score),
                  }}
                >
                  <div className="score-number">{analysisResult.overall_score}</div>
                  <div className="score-total">/ 100</div>
                </div>
                <div className={`rating-badge ${getRatingBadgeClass(analysisResult.overall_score)}`}>
                  <Award size={14} />
                  <span>{analysisResult.rating}</span>
                </div>
              </div>

              <div className="score-details-col">
                <div className="score-disclaimer-card">
                  <ShieldCheck size={16} className="disclaimer-icon" />
                  <p>{analysisResult.disclaimer}</p>
                </div>

                <div className="summary-metrics-grid">
                  <div className="metric-pill">
                    <span className="metric-label">Word Count</span>
                    <span className="metric-value">
                      {analysisResult.summary_metrics?.word_count || 0}
                    </span>
                  </div>
                  <div className="metric-pill">
                    <span className="metric-label">Action Verbs</span>
                    <span className="metric-value">
                      {analysisResult.summary_metrics?.action_verbs_count || 0}
                    </span>
                  </div>
                  <div className="metric-pill">
                    <span className="metric-label">Metrics & KPIs</span>
                    <span className="metric-value">
                      {analysisResult.summary_metrics?.measurable_metrics_count || 0}
                    </span>
                  </div>
                  <div className="metric-pill">
                    <span className="metric-label">Sections Detected</span>
                    <span className="metric-value">
                      {analysisResult.summary_metrics?.sections_detected || 0} / 5
                    </span>
                  </div>
                  <div className="metric-pill">
                    <span className="metric-label">Job Match Ratio</span>
                    <span className="metric-value">
                      {Math.round((analysisResult.summary_metrics?.keyword_match_ratio || 0) * 100)}
                      %
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Category Breakdown Section */}
            <section className="results-section">
              <div className="section-header-toggle" onClick={() => toggleSection('categories')}>
                <div className="section-header-title">
                  <Layers size={18} />
                  <h2>Category-Level Rubric Breakdown</h2>
                </div>
                <button type="button" className="btn-icon">
                  {expandedSections.categories ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>

              {expandedSections.categories && (
                <div className="categories-grid">
                  {/* Contact Info Card */}
                  {analysisResult.categories?.contact_info && (
                    <div className="category-card">
                      <div className="cat-card-header">
                        <span className="cat-title">Contact Information</span>
                        <span className="cat-score">
                          {analysisResult.categories.contact_info.score} /{' '}
                          {analysisResult.categories.contact_info.max_score} pts
                        </span>
                      </div>
                      <div className="cat-progress-bar">
                        <div
                          className="cat-progress-fill"
                          style={{
                            width: `${analysisResult.categories.contact_info.percentage}%`,
                          }}
                        />
                      </div>
                      <p className="cat-rubric-desc">
                        {analysisResult.categories.contact_info.rubric_explanation}
                      </p>
                      <ul className="cat-item-list">
                        {analysisResult.categories.contact_info.checks?.map((chk, i) => (
                          <li key={i} className={`cat-check-item ${chk.status}`}>
                            {chk.status === 'present' ? (
                              <CheckCircle2 size={14} className="text-success" />
                            ) : (
                              <XCircle size={14} className="text-danger" />
                            )}
                            <span className="item-name">{chk.item}:</span>
                            <span className="item-detail">{chk.detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Section Completeness Card */}
                  {analysisResult.categories?.section_completeness && (
                    <div className="category-card">
                      <div className="cat-card-header">
                        <span className="cat-title">Section Completeness</span>
                        <span className="cat-score">
                          {analysisResult.categories.section_completeness.score} /{' '}
                          {analysisResult.categories.section_completeness.max_score} pts
                        </span>
                      </div>
                      <div className="cat-progress-bar">
                        <div
                          className="cat-progress-fill"
                          style={{
                            width: `${analysisResult.categories.section_completeness.percentage}%`,
                          }}
                        />
                      </div>
                      <p className="cat-rubric-desc">
                        {analysisResult.categories.section_completeness.rubric_explanation}
                      </p>
                      <div className="cat-detected-group">
                        <span className="sub-label">Detected Headings:</span>
                        <div className="chip-group">
                          {analysisResult.categories.section_completeness.detected_sections?.map(
                            (sec, i) => (
                              <span key={i} className="chip chip-success">
                                <CheckCircle2 size={12} /> {sec}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                      {analysisResult.categories.section_completeness.missing_sections?.length > 0 && (
                        <div className="cat-detected-group mt-2">
                          <span className="sub-label text-warning">Missing Standard Headings:</span>
                          <div className="chip-group">
                            {analysisResult.categories.section_completeness.missing_sections.map(
                              (sec, i) => (
                                <span key={i} className="chip chip-warning">
                                  <AlertCircle size={12} /> {sec}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Measurable Achievements Card */}
                  {analysisResult.categories?.measurable_achievements && (
                    <div className="category-card">
                      <div className="cat-card-header">
                        <span className="cat-title">Measurable Impact & Verbs</span>
                        <span className="cat-score">
                          {analysisResult.categories.measurable_achievements.score} /{' '}
                          {analysisResult.categories.measurable_achievements.max_score} pts
                        </span>
                      </div>
                      <div className="cat-progress-bar">
                        <div
                          className="cat-progress-fill"
                          style={{
                            width: `${analysisResult.categories.measurable_achievements.percentage}%`,
                          }}
                        />
                      </div>
                      <p className="cat-rubric-desc">
                        {analysisResult.categories.measurable_achievements.rubric_explanation}
                      </p>
                      <div className="cat-detected-group">
                        <span className="sub-label">
                          Metrics Identified (
                          {analysisResult.categories.measurable_achievements.metrics_count}):
                        </span>
                        <div className="chip-group">
                          {analysisResult.categories.measurable_achievements.metrics_sample?.map(
                            (m, i) => (
                              <span key={i} className="chip chip-neutral">
                                {m}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                      <div className="cat-detected-group mt-2">
                        <span className="sub-label">
                          Action Verbs Identified (
                          {analysisResult.categories.measurable_achievements.verbs_count}):
                        </span>
                        <div className="chip-group">
                          {analysisResult.categories.measurable_achievements.verbs_sample?.map(
                            (v, i) => (
                              <span key={i} className="chip chip-neutral">
                                {v}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Readability & Formatting Card */}
                  {analysisResult.categories?.readability_formatting && (
                    <div className="category-card">
                      <div className="cat-card-header">
                        <span className="cat-title">Readability & Scannability</span>
                        <span className="cat-score">
                          {analysisResult.categories.readability_formatting.score} /{' '}
                          {analysisResult.categories.readability_formatting.max_score} pts
                        </span>
                      </div>
                      <div className="cat-progress-bar">
                        <div
                          className="cat-progress-fill"
                          style={{
                            width: `${analysisResult.categories.readability_formatting.percentage}%`,
                          }}
                        />
                      </div>
                      <p className="cat-rubric-desc">
                        {analysisResult.categories.readability_formatting.rubric_explanation}
                      </p>
                      <div className="readability-stats">
                        <div className="stat-item">
                          <span className="stat-title">Word Count:</span>
                          <span className="stat-val">
                            {analysisResult.categories.readability_formatting.word_count}
                          </span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-title">Bullet Density:</span>
                          <span className="stat-val">
                            {analysisResult.categories.readability_formatting.bullet_count} items
                          </span>
                        </div>
                      </div>
                      <p className="readability-feedback">
                        {analysisResult.categories.readability_formatting.feedback}
                      </p>
                    </div>
                  )}

                  {/* Job Relevance Card */}
                  {analysisResult.categories?.job_relevance && (
                    <div className="category-card">
                      <div className="cat-card-header">
                        <span className="cat-title">Job Relevance Alignment</span>
                        <span className="cat-score">
                          {analysisResult.categories.job_relevance.score} /{' '}
                          {analysisResult.categories.job_relevance.max_score} pts
                        </span>
                      </div>
                      <div className="cat-progress-bar">
                        <div
                          className="cat-progress-fill"
                          style={{
                            width: `${analysisResult.categories.job_relevance.percentage}%`,
                          }}
                        />
                      </div>
                      <p className="cat-rubric-desc">
                        {analysisResult.categories.job_relevance.rubric_explanation}
                      </p>
                      <div className="jd-match-summary">
                        {analysisResult.categories.job_relevance.has_job_description ? (
                          <div className="stat-item">
                            <span className="stat-title">Keyword Match Ratio:</span>
                            <span className="stat-val text-primary font-bold">
                              {Math.round(
                                (analysisResult.categories.job_relevance.match_ratio || 0) * 100
                              )}
                              %
                            </span>
                          </div>
                        ) : (
                          <div className="jd-notice-box">
                            <AlertCircle size={14} />
                            <span>
                              Evaluated with baseline relevance. Paste a job description to score
                              exact keyword alignment.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Keyword Match & Missing Terms Section */}
            <section className="results-section">
              <div className="section-header-toggle" onClick={() => toggleSection('keywords')}>
                <div className="section-header-title">
                  <Target size={18} />
                  <h2>Job Description Keyword Coverage</h2>
                </div>
                <div className="keyword-filter-tabs" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`filter-btn ${keywordFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setKeywordFilter('all')}
                  >
                    All ({analysisResult.matched_keywords?.length || 0} matched /{' '}
                    {analysisResult.missing_keywords?.length || 0} missing)
                  </button>
                  <button
                    type="button"
                    className={`filter-btn ${keywordFilter === 'matched' ? 'active' : ''}`}
                    onClick={() => setKeywordFilter('matched')}
                  >
                    Matched ({analysisResult.matched_keywords?.length || 0})
                  </button>
                  <button
                    type="button"
                    className={`filter-btn ${keywordFilter === 'missing' ? 'active' : ''}`}
                    onClick={() => setKeywordFilter('missing')}
                  >
                    Missing ({analysisResult.missing_keywords?.length || 0})
                  </button>
                </div>
                <button type="button" className="btn-icon">
                  {expandedSections.keywords ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>

              {expandedSections.keywords && (
                <div className="keywords-panel">
                  {analysisResult.matched_keywords?.length === 0 &&
                  analysisResult.missing_keywords?.length === 0 ? (
                    <div className="empty-keywords-banner">
                      <HelpCircle size={20} />
                      <div>
                        <h4>No Job Description Provided</h4>
                        <p>
                          To compare required skills, competencies, and tools against your resume,
                          paste a Job Description and re-run analysis.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="keywords-grid">
                      {/* Matched Keywords */}
                      {(keywordFilter === 'all' || keywordFilter === 'matched') && (
                        <div className="keyword-col">
                          <h4 className="kw-col-title text-success">
                            <CheckCircle2 size={16} />
                            <span>Matched Keywords ({analysisResult.matched_keywords?.length})</span>
                          </h4>
                          <p className="kw-col-desc">
                            Found in your resume text with evidence context:
                          </p>
                          <div className="kw-chip-wrap">
                            {analysisResult.matched_keywords?.map((kw, i) => {
                              const termName = kw.term || kw.keyword;
                              const isActive = (activeEvidence?.term || activeEvidence?.keyword) === termName;
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className={`kw-chip kw-chip-matched ${isActive ? 'active-evidence' : ''}`}
                                  onClick={() => setActiveEvidence(kw)}
                                >
                                  <span className="kw-name">{termName}</span>
                                  <span className="kw-count">{kw.count}x</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Missing Keywords */}
                      {(keywordFilter === 'all' || keywordFilter === 'missing') && (
                        <div className="keyword-col">
                          <h4 className="kw-col-title text-warning">
                            <AlertTriangle size={16} />
                            <span>Missing Keywords ({analysisResult.missing_keywords?.length})</span>
                          </h4>
                          <p className="kw-col-desc">
                            Identified in the job description but not detected in your resume:
                          </p>
                          <div className="kw-chip-wrap">
                            {analysisResult.missing_keywords?.map((kw, i) => {
                              const termName = kw.term || kw.keyword;
                              const tag = kw.importance || kw.category || 'Target Skill';
                              return (
                                <span
                                  key={i}
                                  className="kw-chip kw-chip-missing priority-medium"
                                  title={kw.reason || `Target skill: ${termName}`}
                                >
                                  <span className="kw-name">{termName}</span>
                                  <span className="kw-importance-tag">{tag}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Active Evidence Drawer */}
                  {activeEvidence && (
                    <div className="evidence-card">
                      <div className="evidence-header">
                        <div className="evidence-title">
                          <CheckCircle2 size={16} className="text-success" />
                          <span>
                            Evidence for keyword <strong>&quot;{activeEvidence.term || activeEvidence.keyword}&quot;</strong> (found{' '}
                            {activeEvidence.count} times)
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => setActiveEvidence(null)}
                        >
                          ×
                        </button>
                      </div>
                      <blockquote className="evidence-snippet">
                        &quot;...{activeEvidence.evidence}...&quot;
                      </blockquote>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Prioritized Actionable Recommendations */}
            <section className="results-section">
              <div className="section-header-toggle" onClick={() => toggleSection('suggestions')}>
                <div className="section-header-title">
                  <Zap size={18} />
                  <h2>Prioritized Optimization Suggestions</h2>
                </div>
                <button type="button" className="btn-icon">
                  {expandedSections.suggestions ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>

              {expandedSections.suggestions && (
                <div className="suggestions-list">
                  {analysisResult.suggestions?.map((item, idx) => (
                    <article key={idx} className={`suggestion-card priority-${(item.priority || 'medium').toLowerCase()}`}>
                      <div className="sug-header">
                        <span className={`priority-tag ${(item.priority || 'medium').toLowerCase()}`}>
                          {item.priority} Priority
                        </span>
                        <span className="cat-tag">{item.category}</span>
                      </div>
                      <h4 className="sug-title">{item.title || item.category}</h4>
                      <p className="sug-description">{item.description || item.message}</p>
                      <div className="sug-impact">
                        <span className="impact-label">ATS Impact:</span>
                        <span className="impact-text">
                          {item.impact || 'Improves ATS parsing and recruiter alignment.'}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Before / After Concrete Bullet Transformation Examples */}
            {analysisResult.examples?.length > 0 && (
              <section className="results-section">
                <div className="section-header-toggle" onClick={() => toggleSection('examples')}>
                  <div className="section-header-title">
                    <BookOpen size={18} />
                    <h2>Concrete Before & After Bullet Transformations</h2>
                  </div>
                  <button type="button" className="btn-icon">
                    {expandedSections.examples ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                </div>

                {expandedSections.examples && (
                  <div className="examples-container">
                    <p className="examples-guidance">
                      Transform passive task descriptions into measurable accomplishments. Notice
                      how each example quantifies results without fabricating false qualifications:
                    </p>

                    <div className="examples-grid">
                      {analysisResult.examples.map((ex, idx) => (
                        <div key={idx} className="example-card">
                          <div className="example-block original">
                            <span className="example-badge before">Before (Task-Oriented)</span>
                            <p className="example-text">{ex.before || ex.original}</p>
                          </div>
                          <div className="example-arrow">
                            <ArrowRight size={20} />
                          </div>
                          <div className="example-block improved">
                            <span className="example-badge after">After (Impact-Quantified)</span>
                            <p className="example-text">{ex.after || ex.improved}</p>
                          </div>
                          <div className="example-rationale">
                            <strong>Why ATS and Recruiters Prefer This:</strong> {ex.rationale || ex.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Google Gemini AI Copilot & Job-Fit Insights Section */}
            <section className="results-section ai-copilot-section">
              <div className="section-header-toggle" onClick={() => toggleSection('aiCopilot')}>
                <div className="section-header-title ai-gradient-title">
                  <Sparkles size={18} className="text-ai-purple" />
                  <h2>ResumeZ AI Job-Fit &amp; Optimization Copilot</h2>
                  <span className="badge-ai-model">{aiStatus.model || 'ResumeZ AI'}</span>
                </div>
                <button type="button" className="btn-icon">
                  {expandedSections.aiCopilot ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>

              {expandedSections.aiCopilot && (
                <div className="ai-copilot-panel">
                  {/* Third-party AI Disclosure */}
                  <div className="ai-disclosure-banner">
                    <ShieldCheck size={16} />
                    <span>
                      <strong>Privacy &amp; Grounding Guarantee:</strong> Powered by ResumeZ AI engine. Candidate text is analyzed strictly in-memory during this active request. We never store prompts or resume text on disk or train third-party public models.
                    </span>
                  </div>

                  {!aiStatus.available ? (
                    <div className="ai-unavailable-card">
                      <div className="ai-unavail-icon">
                        <Bot size={28} />
                      </div>
                      <div className="ai-unavail-body">
                        <h4>ResumeZ AI Features Currently Unconfigured</h4>
                        <p>
                          Deep semantic job-fit evaluation and personalized AI rewrite suggestions require a <code>GEMINI_API_KEY</code> configured in the backend environment.
                        </p>
                        <p className="ai-unavail-note">
                          Note: Your deterministic ATS compatibility score ({analysisResult.overall_score}/100) and keyword breakdown above are 100% active and uncompromised.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="ai-tools-container">
                      <div className="ai-action-buttons-row">
                        <button
                          type="button"
                          className="btn btn-outline ai-tool-btn"
                          disabled={loadingAiJobFit}
                          onClick={handleRunAiJobFit}
                        >
                          {loadingAiJobFit ? (
                            <>
                              <RefreshCw size={15} className="spin" />
                              <span>Evaluating Job-Fit via AI...</span>
                            </>
                          ) : (
                            <>
                              <Target size={15} />
                              <span>Analyze AI Job-Fit Alignment</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline ai-tool-btn"
                          disabled={loadingAiSuggestions}
                          onClick={handleRunAiSuggestions}
                        >
                          {loadingAiSuggestions ? (
                            <>
                              <RefreshCw size={15} className="spin" />
                              <span>Generating AI Suggestions...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles size={15} />
                              <span>Generate Deep AI Improvement Suggestions</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Job Fit Error Banner */}
                      {aiJobFitError && (
                        <div className="ats-alert ats-alert-error" role="alert">
                          <AlertCircle size={16} />
                          <span>{aiJobFitError}</span>
                        </div>
                      )}

                      {/* Suggestions Error Banner */}
                      {aiSuggestionsError && (
                        <div className="ats-alert ats-alert-error" role="alert">
                          <AlertCircle size={16} />
                          <span>{aiSuggestionsError}</span>
                        </div>
                      )}

                      {/* Render Job Fit Result */}
                      {aiJobFit && (
                        <div className="ai-result-card job-fit-card">
                          <div className="ai-card-badge">
                            <Target size={14} />
                            <span>Grounded Job-Fit Assessment</span>
                          </div>
                          <p className="ai-overview-text">{aiJobFit.match_overview}</p>

                          <div className="ai-fit-grid">
                            <div className="ai-fit-col">
                              <h5 className="text-success">Strongest Qualifications</h5>
                              <div className="chip-group">
                                {aiJobFit.strongest_qualifications?.map((q, idx) => (
                                  <span key={idx} className="chip chip-success">
                                    <CheckCircle2 size={12} /> {q}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="ai-fit-col">
                              <h5 className="text-primary">Transferable Skills</h5>
                              <div className="chip-group">
                                {aiJobFit.transferable_skills?.map((s, idx) => (
                                  <span key={idx} className="chip chip-neutral">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {aiJobFit.missing_or_unclear_requirements?.length > 0 && (
                            <div className="ai-fit-missing-block">
                              <h5 className="text-warning">Missing or Unclear in Resume</h5>
                              <div className="chip-group">
                                {aiJobFit.missing_or_unclear_requirements.map((m, idx) => (
                                  <span key={idx} className="chip chip-warning">
                                    <AlertTriangle size={12} /> {m}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {aiJobFit.recommendations?.length > 0 && (
                            <div className="ai-fit-recs-block">
                              <h5>Strategic Alignment Next Steps</h5>
                              <ul className="ai-recs-list">
                                {aiJobFit.recommendations.map((rec, idx) => (
                                  <li key={idx}>{rec}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <p className="ai-card-disclaimer">{aiJobFit.disclaimer}</p>
                        </div>
                      )}

                      {/* Render AI Suggestions Result */}
                      {aiSuggestions && (
                        <div className="ai-result-card suggestions-card">
                          <div className="ai-card-badge">
                            <Sparkles size={14} />
                            <span>ResumeZ AI Recommendations</span>
                          </div>
                          <p className="ai-overview-text">{aiSuggestions.summary_assessment}</p>

                          <div className="ai-suggestions-grid">
                            {aiSuggestions.suggestions?.map((sug, idx) => (
                              <article key={idx} className="ai-suggestion-box">
                                <span className="cat-tag">{sug.category}</span>
                                <h6>Weakness:</h6>
                                <p className="weakness-text">{sug.current_weakness}</p>
                                <h6>Recommended Change:</h6>
                                <p className="suggested-change-text">{sug.suggested_change}</p>
                                <span className="rationale-note">
                                  <strong>Why:</strong> {sug.rationale}
                                </span>
                              </article>
                            ))}
                          </div>
                          <p className="ai-card-disclaimer">{aiSuggestions.disclaimer}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Full Rubric Modal */}
        {rubricModalOpen && (
          <div className="modal-backdrop" onClick={() => setRubricModalOpen(false)}>
            <div className="modal-card rubric-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Transparent 100-Point Baseline Rubric</h3>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => setRubricModalOpen(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal-body rubric-modal-body">
                <div className="rubric-expl-item">
                  <h4>1. Contact Information (15 Points)</h4>
                  <p>
                    Ensures recruiters and automated ATS candidate pipelines can reach you reliably:
                  </p>
                  <ul>
                    <li>Valid Email Address: <strong>5 pts</strong></li>
                    <li>Standard Phone Number: <strong>4 pts</strong></li>
                    <li>City, State/Country: <strong>3 pts</strong></li>
                    <li>Professional Link (LinkedIn, GitHub, Portfolio): <strong>3 pts</strong></li>
                  </ul>
                </div>

                <div className="rubric-expl-item">
                  <h4>2. Section Completeness (25 Points)</h4>
                  <p>
                    Recognizes canonical ATS headings needed for accurate section parsing:
                  </p>
                  <ul>
                    <li>Work Experience / Professional History: <strong>7 pts</strong></li>
                    <li>Education / Academics: <strong>6 pts</strong></li>
                    <li>Skills / Technical Proficiencies: <strong>6 pts</strong></li>
                    <li>Professional Summary / Profile: <strong>3 pts</strong></li>
                    <li>Key Projects / Portfolio: <strong>3 pts</strong></li>
                  </ul>
                </div>

                <div className="rubric-expl-item">
                  <h4>3. Measurable Impact & Action Verbs (25 Points)</h4>
                  <p>
                    Screens for high-signal accomplishment metrics and strong active language:
                  </p>
                  <ul>
                    <li>Quantified Metrics (%, $, multipliers, scale): <strong>13 pts</strong></li>
                    <li>Curated Action Verbs (architected, spearheaded, accelerated): <strong>12 pts</strong></li>
                  </ul>
                </div>

                <div className="rubric-expl-item">
                  <h4>4. Readability & Scannability (15 Points)</h4>
                  <p>
                    Evaluates parsing scannability and structural formatting balance:
                  </p>
                  <ul>
                    <li>Document Length (optimal 350-1,100 words): <strong>6 pts</strong></li>
                    <li>Bullet Point Scannability Density: <strong>5 pts</strong></li>
                    <li>Sentence & Line Balance: <strong>4 pts</strong></li>
                  </ul>
                </div>

                <div className="rubric-expl-item">
                  <h4>5. Job Description Relevance (20 Points)</h4>
                  <p>
                    Compares qualification coverage when a job description is provided:
                  </p>
                  <ul>
                    <li>Keyword Match Ratio & Qualification Alignment: <strong>20 pts</strong></li>
                    <li>Baseline relevance awarded when no description is attached: <strong>14 pts</strong></li>
                  </ul>
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setRubricModalOpen(false)}
                >
                  Understood
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
