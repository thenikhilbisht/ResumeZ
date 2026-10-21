import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import ResumePreview from '../components/editor/ResumePreview';
import AiCopilotModal from '../components/editor/AiCopilotModal';
import { SAMPLE_RESUME_DATA } from '../components/editor/sampleData';
import {
  ArrowLeft,
  Save,
  Printer,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Eye,
  Edit3,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  User,
  FileText,
  Layout,
  FileCheck2,
  Globe,
  Copy,
  ExternalLink,
  ShieldCheck,
  Lock,
} from 'lucide-react';

export default function ResumeEditorPage() {
  const { resumeId } = useParams();
  const navigate = useNavigate();

  // Root Record States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('Untitled Resume');
  const [targetJob, setTargetJob] = useState('');

  // Structured Resume Data States
  const [template, setTemplate] = useState('modern');
  const [personal, setPersonal] = useState({
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    github: '',
  });
  const [summary, setSummary] = useState('');
  const [experience, setExperience] = useState([]);
  const [education, setEducation] = useState([]);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);

  // UI Control States
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'unsaved' | 'error'
  const [saveMessage, setSaveMessage] = useState('');
  const [lastSaved, setLastSaved] = useState(null);
  const [activeSection, setActiveSection] = useState('personal'); // accordion
  const [mobileTab, setMobileTab] = useState('edit'); // 'edit' | 'preview'
  const [zoom, setZoom] = useState(0.95);

  // Public Sharing States
  const [isPublic, setIsPublic] = useState(false);
  const [publicSlug, setPublicSlug] = useState('');
  const [publicViewCount, setPublicViewCount] = useState(0);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Gemini AI Copilot States
  const [aiStatus, setAiStatus] = useState({ available: false, model: '', message: '' });
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiModalProps, setAiModalProps] = useState({
    mode: 'rewrite',
    sectionType: 'summary',
    text: '',
    targetLabel: '',
    callback: null,
  });

  const isInitialMount = useRef(true);
  const autoSaveTimerRef = useRef(null);
  const hasLoadedSuccessfully = useRef(false);

  // Helper to normalize loaded resume data safely
  const normalizeData = (raw) => {
    const data = raw?.resume_data || {};
    return {
      template: data.template || 'modern',
      personal: {
        fullName: data.personal?.fullName || '',
        headline: data.personal?.headline || raw?.target_job || '',
        email: data.personal?.email || '',
        phone: data.personal?.phone || '',
        location: data.personal?.location || '',
        website: data.personal?.website || '',
        linkedin: data.personal?.linkedin || '',
        github: data.personal?.github || '',
      },
      summary: data.summary || '',
      experience: Array.isArray(data.experience) ? data.experience : [],
      education: Array.isArray(data.education) ? data.education : [],
      skills: Array.isArray(data.skills) ? data.skills : [],
      projects: Array.isArray(data.projects) ? data.projects : [],
    };
  };

  const [reloadTrigger, setReloadTrigger] = useState(0);

  const handleRetry = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadTrigger((prev) => prev + 1);
  }, []);

  // Fetch Resume on Mount and on Retry
  useEffect(() => {
    let ignore = false;

    async function fetchResumeData() {
      const numId = Number(resumeId);
      if (!resumeId || isNaN(numId) || numId <= 0) {
        if (!ignore) {
          setError('Invalid resume identifier. Please open a valid resume from your dashboard.');
          setLoading(false);
        }
        return;
      }

      try {
        const data = await api.resumes.get(resumeId);
        if (ignore) return;

        setTitle(data.title || 'Untitled Resume');
        setTargetJob(data.target_job || '');

        const normalized = normalizeData(data);
        setTemplate(normalized.template);
        setPersonal(normalized.personal);
        setSummary(normalized.summary);
        setExperience(normalized.experience);
        setEducation(normalized.education);
        setSkills(normalized.skills);
        setProjects(normalized.projects);
        setIsPublic(Boolean(data.is_public));
        setPublicSlug(data.public_slug || '');
        setPublicViewCount(data.public_view_count || 0);
        setSaveStatus('saved');
        setLastSaved(data.updated_at ? new Date(data.updated_at) : new Date());
        hasLoadedSuccessfully.current = true;
      } catch (err) {
        if (!ignore) {
          if (err.status === 404) {
            setError(`Resume #${resumeId} could not be found. It may have been deleted or belongs to another account.`);
          } else {
            setError(err.message || 'Failed to load resume. Access may be restricted or a network error occurred.');
          }
        }
      } finally {
        if (!ignore) {
          setLoading(false);
          setTimeout(() => {
            isInitialMount.current = false;
          }, 150);
        }
      }
    }

    fetchResumeData();

    // Check Gemini AI availability
    api.ai.status()
      .then((status) => {
        if (!ignore) setAiStatus(status);
      })
      .catch(() => {
        if (!ignore) setAiStatus({ available: false, model: '', message: 'AI unavailable' });
      });

    return () => {
      ignore = true;
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [resumeId, reloadTrigger]);


  // Combined resume_data payload for preview and saving
  const currentResumeData = useMemo(() => {
    return {
      template,
      personal,
      summary,
      experience,
      education,
      skills,
      projects,
    };
  }, [template, personal, summary, experience, education, skills, projects]);

  // Save Function - Protected against saving empty initial data over existing records
  const saveResume = useCallback(
    async (showFeedback = true) => {
      if (!resumeId || loading || Boolean(error) || !hasLoadedSuccessfully.current) {
        return;
      }

      try {
        setSaveStatus('saving');
        await api.resumes.update(resumeId, {
          title: title.trim() || 'Untitled Resume',
          target_job: targetJob.trim() || null,
          resume_data: currentResumeData,
        });

        setSaveStatus('saved');
        setLastSaved(new Date());
        if (showFeedback) {
          setSaveMessage('Resume saved successfully');
          setTimeout(() => setSaveMessage(''), 3000);
        }
      } catch (err) {
        setSaveStatus('error');
        setSaveMessage(err.message || 'Failed to save changes');
        setTimeout(() => setSaveMessage(''), 4000);
      }
    },
    [resumeId, loading, error, title, targetJob, currentResumeData]
  );

  // Track changes to trigger unsaved state and debounced autosave
  useEffect(() => {
    if (isInitialMount.current || loading || Boolean(error) || !hasLoadedSuccessfully.current) return;

    setSaveStatus('unsaved');

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      saveResume(false);
    }, 2500);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [title, targetJob, currentResumeData, loading, error, saveResume]);


  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveResume(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveResume]);

  // Warn before closing tab if unsaved
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (saveStatus === 'unsaved') {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);

  // Handler to load rich sample data
  const handleLoadSampleData = () => {
    if (
      (personal.fullName || experience.length > 0) &&
      !window.confirm('Replace current editor fields with executive sample data?')
    ) {
      return;
    }

    setTemplate(SAMPLE_RESUME_DATA.template);
    setPersonal(SAMPLE_RESUME_DATA.personal);
    setSummary(SAMPLE_RESUME_DATA.summary);
    setExperience(SAMPLE_RESUME_DATA.experience);
    setEducation(SAMPLE_RESUME_DATA.education);
    setSkills(SAMPLE_RESUME_DATA.skills);
    setProjects(SAMPLE_RESUME_DATA.projects);
    if (!targetJob) setTargetJob(SAMPLE_RESUME_DATA.personal.headline);
  };

  // Handle toggling public resume publishing
  const handleTogglePublish = async () => {
    try {
      setShareLoading(true);
      setShareFeedback('');
      const targetState = !isPublic;
      const res = await api.resumes.publish(resumeId, { is_public: targetState });
      setIsPublic(Boolean(res.is_public));
      setPublicSlug(res.public_slug || '');
      setShareFeedback(
        targetState
          ? 'Resume published successfully! Anyone with your private slug can view your profile.'
          : 'Resume is now private. Public access has been revoked.'
      );
    } catch (err) {
      setShareFeedback(err.message || 'Failed to update publication status.');
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyPublicLink = () => {
    if (!publicSlug) return;
    const url = `${window.location.origin}/p/${publicSlug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Open Gemini AI Copilot Helper
  const openAiCopilot = ({
    mode = 'rewrite',
    sectionType = 'summary',
    text = '',
    label = '',
    callback,
  }) => {
    setAiModalProps({
      mode,
      sectionType,
      text,
      targetLabel: label,
      callback,
    });
    setAiModalOpen(true);
  };

  // Section Accordion Toggle
  const toggleSection = (sectionKey) => {
    setActiveSection((prev) => (prev === sectionKey ? '' : sectionKey));
  };

  // --- Handlers for Personal Info ---
  const handlePersonalChange = (field, value) => {
    setPersonal((prev) => ({ ...prev, [field]: value }));
  };

  // --- Handlers for Experience ---
  const addExperience = () => {
    const newItem = {
      id: `exp-${Date.now()}`,
      title: '',
      company: '',
      location: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    };
    setExperience((prev) => [newItem, ...prev]);
    setActiveSection('experience');
  };

  const updateExperience = (id, field, value) => {
    setExperience((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeExperience = (id) => {
    setExperience((prev) => prev.filter((item) => item.id !== id));
  };

  // --- Handlers for Education ---
  const addEducation = () => {
    const newItem = {
      id: `edu-${Date.now()}`,
      degree: '',
      field: '',
      school: '',
      location: '',
      graduationDate: '',
      gpa: '',
    };
    setEducation((prev) => [...prev, newItem]);
    setActiveSection('education');
  };

  const updateEducation = (id, field, value) => {
    setEducation((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeEducation = (id) => {
    setEducation((prev) => prev.filter((item) => item.id !== id));
  };

  // --- Handlers for Skills ---
  const addSkillCategory = () => {
    const newItem = {
      id: `skill-${Date.now()}`,
      category: 'Technical Skills',
      items: '',
    };
    setSkills((prev) => [...prev, newItem]);
    setActiveSection('skills');
  };

  const updateSkillCategory = (id, field, value) => {
    setSkills((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeSkillCategory = (id) => {
    setSkills((prev) => prev.filter((item) => item.id !== id));
  };

  // --- Handlers for Projects ---
  const addProject = () => {
    const newItem = {
      id: `proj-${Date.now()}`,
      name: '',
      role: '',
      link: '',
      techStack: '',
      description: '',
    };
    setProjects((prev) => [...prev, newItem]);
    setActiveSection('projects');
  };

  const updateProject = (id, field, value) => {
    setProjects((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeProject = (id) => {
    setProjects((prev) => prev.filter((item) => item.id !== id));
  };

  // Print / Export PDF Handler
  const handlePrint = () => {
    window.print();
  };

  // Format timestamp helper
  const formatTime = (date) => {
    if (!date) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="resume-editor-page">
        <header className="editor-top-bar hide-print">
          <div className="top-bar-left">
            <Link to="/dashboard" className="btn btn-ghost btn-sm" title="Back to Dashboard">
              <ArrowLeft size={16} />
              <span>Dashboard</span>
            </Link>
            <div className="editor-loading-chip">
              <span className="spinner-sm" />
              <span>Loading resume #{resumeId}...</span>
            </div>
          </div>
        </header>
        <div className="editor-loading-screen" role="status" aria-live="polite">
          <div className="spinner" />
          <p>Loading your resume workspace...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="resume-editor-page">
        <header className="editor-top-bar hide-print">
          <div className="top-bar-left">
            <Link to="/dashboard" className="btn btn-ghost btn-sm" title="Back to Dashboard">
              <ArrowLeft size={16} />
              <span>Dashboard</span>
            </Link>
          </div>
        </header>
        <div className="editor-error-screen" role="alert">
          <div className="error-card">
            <AlertCircle size={40} className="error-icon" />
            <h2>Unable to Load Resume</h2>
            <p>{error}</p>
            <div className="error-actions">
              <button
                type="button"
                onClick={handleRetry}
                className="btn btn-primary"
              >
                <RotateCcw size={15} />
                <span>Retry</span>
              </button>
              <Link to="/dashboard" className="btn btn-secondary">
                Return to Dashboard
              </Link>
              <Link to="/builder" className="btn btn-ghost">
                Create New Resume
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="resume-editor-page">
      {/* Top Application Bar */}
      <header className="editor-top-bar hide-print">
        <div className="top-bar-left">
          <Link to="/dashboard" className="btn btn-ghost btn-sm" title="Back to Dashboard">
            <ArrowLeft size={16} />
            <span className="hide-mobile">Dashboard</span>
          </Link>
          <div className="title-edit-group">
            <input
              type="text"
              className="editor-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Resume Title"
              title="Click to rename resume"
            />
            <input
              type="text"
              className="editor-target-input hide-mobile"
              value={targetJob}
              onChange={(e) => setTargetJob(e.target.value)}
              placeholder="Target Role (e.g. Senior Backend Engineer)"
            />
          </div>
        </div>

        <div className="top-bar-center hide-mobile">
          <div className="template-select-pill-group">
            <span className="template-label">
              <Layout size={13} />
              <span>Template:</span>
            </span>
            <button
              type="button"
              className={`template-pill ${template === 'modern' ? 'active' : ''}`}
              onClick={() => setTemplate('modern')}
            >
              Modern
            </button>
            <button
              type="button"
              className={`template-pill ${template === 'classic' ? 'active' : ''}`}
              onClick={() => setTemplate('classic')}
            >
              Classic
            </button>
            <button
              type="button"
              className={`template-pill ${template === 'minimal' ? 'active' : ''}`}
              onClick={() => setTemplate('minimal')}
            >
              Minimal
            </button>
            <button
              type="button"
              className={`template-pill ${template === 'executive' ? 'active' : ''}`}
              onClick={() => setTemplate('executive')}
            >
              Executive
            </button>
            <button
              type="button"
              className={`template-pill ${template === 'technical' ? 'active' : ''}`}
              onClick={() => setTemplate('technical')}
            >
              Technical
            </button>
          </div>
        </div>

        <div className="top-bar-right">
          <button
            type="button"
            className={`btn btn-sm ${isPublic ? 'btn-outline' : 'btn-ghost'}`}
            onClick={() => setShareModalOpen(true)}
            title="Public Web Profile & Privacy Controls"
          >
            <Globe size={14} className={isPublic ? 'text-success' : ''} />
            <span className="hide-mobile">{isPublic ? 'Public Web' : 'Share Web'}</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(`/ats-analyzer?resumeId=${resumeId}`)}
            title="Scan this resume with ATS Analyzer"
          >
            <FileCheck2 size={14} />
            <span className="hide-mobile">ATS Score</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm hide-mobile"
            onClick={handleLoadSampleData}
            title="Populate with sample content to see full layout"
          >
            <Sparkles size={14} />
            <span>Sample Data</span>
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm ai-header-btn"
            onClick={() =>
              openAiCopilot({
                mode: 'rewrite',
                sectionType: 'summary',
                text: summary,
                label: 'Executive Summary',
                callback: (newVal) => setSummary(newVal),
              })
            }
            title="Open AI Copilot"
          >
            <Sparkles size={14} className="text-ai-purple" />
            <span>AI Copilot</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handlePrint}
            title="Print or Save as A4 PDF"
          >
            <Printer size={15} />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${saveStatus === 'unsaved' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => saveResume(true)}
            disabled={saveStatus === 'saving'}
            title="Save changes (Ctrl+S)"
          >
            {saveStatus === 'saving' ? (
              <>
                <span className="spinner-sm" />
                <span>Saving...</span>
              </>
            ) : saveStatus === 'unsaved' ? (
              <>
                <Save size={14} />
                <span>Save</span>
              </>
            ) : (
              <>
                <Check size={14} />
                <span className="hide-mobile">Saved</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Global feedback message toast */}
      {saveMessage && (
        <div className={`editor-toast-banner hide-print ${saveStatus === 'error' ? 'error' : 'success'}`}>
          {saveStatus === 'error' ? <AlertCircle size={15} /> : <Check size={15} />}
          <span>{saveMessage}</span>
          {lastSaved && saveStatus === 'saved' && (
            <span className="timestamp">({formatTime(lastSaved)})</span>
          )}
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="mobile-tab-bar hide-print">
        <button
          type="button"
          className={`mobile-tab-btn ${mobileTab === 'edit' ? 'active' : ''}`}
          onClick={() => setMobileTab('edit')}
        >
          <Edit3 size={15} />
          <span>Editor</span>
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${mobileTab === 'preview' ? 'active' : ''}`}
          onClick={() => setMobileTab('preview')}
        >
          <Eye size={15} />
          <span>Live Preview</span>
        </button>
      </div>

      {/* Main Workspace Layout */}
      <div className="editor-main-layout">
        {/* Left Side: Form Controls */}
        <aside
          className={`editor-sidebar-panel hide-print ${mobileTab === 'edit' ? 'mobile-visible' : 'mobile-hidden'}`}
        >
          {/* Mobile Template Selector */}
          <div className="mobile-template-picker show-mobile">
            <label>Template:</label>
            <select value={template} onChange={(e) => setTemplate(e.target.value)}>
              <option value="modern">Modern Executive</option>
              <option value="classic">Classic Serif</option>
              <option value="minimal">Clean Minimalist</option>
            </select>
          </div>

          {/* Section 1: Personal Details */}
          <section className="accordion-section">
            <button
              type="button"
              className="accordion-header"
              onClick={() => toggleSection('personal')}
              aria-expanded={activeSection === 'personal'}
            >
              <div className="accordion-header-left">
                <User size={16} className="accordion-icon" />
                <span className="accordion-title">Personal Information</span>
              </div>
              {activeSection === 'personal' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {activeSection === 'personal' && (
              <div className="accordion-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      value={personal.fullName}
                      onChange={(e) => handlePersonalChange('fullName', e.target.value)}
                      placeholder="e.g. Alex Morgan"
                    />
                  </div>
                  <div className="form-group">
                    <label>Professional Headline</label>
                    <input
                      type="text"
                      value={personal.headline}
                      onChange={(e) => handlePersonalChange('headline', e.target.value)}
                      placeholder="e.g. Senior Software Engineer"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={personal.email}
                      onChange={(e) => handlePersonalChange('email', e.target.value)}
                      placeholder="alex@example.com"
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={personal.phone}
                      onChange={(e) => handlePersonalChange('phone', e.target.value)}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Location (City, Country)</label>
                    <input
                      type="text"
                      value={personal.location}
                      onChange={(e) => handlePersonalChange('location', e.target.value)}
                      placeholder="San Francisco, CA"
                    />
                  </div>
                  <div className="form-group">
                    <label>Portfolio / Website</label>
                    <input
                      type="url"
                      value={personal.website}
                      onChange={(e) => handlePersonalChange('website', e.target.value)}
                      placeholder="https://portfolio.dev"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>LinkedIn Profile</label>
                    <input
                      type="text"
                      value={personal.linkedin}
                      onChange={(e) => handlePersonalChange('linkedin', e.target.value)}
                      placeholder="linkedin.com/in/username"
                    />
                  </div>
                  <div className="form-group">
                    <label>GitHub Profile</label>
                    <input
                      type="text"
                      value={personal.github}
                      onChange={(e) => handlePersonalChange('github', e.target.value)}
                      placeholder="github.com/username"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Section 2: Professional Summary */}
          <section className="accordion-section">
            <button
              type="button"
              className="accordion-header"
              onClick={() => toggleSection('summary')}
              aria-expanded={activeSection === 'summary'}
            >
              <div className="accordion-header-left">
                <FileText size={16} className="accordion-icon" />
                <span className="accordion-title">Professional Summary</span>
              </div>
              {activeSection === 'summary' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {activeSection === 'summary' && (
              <div className="accordion-body">
                <div className="form-group">
                  <div className="label-with-ai">
                    <label>Executive Overview</label>
                    <button
                      type="button"
                      className="btn-ai-sparkle-sm"
                      onClick={() =>
                        openAiCopilot({
                          mode: 'rewrite',
                          sectionType: 'summary',
                          text: summary,
                          label: 'Professional Summary',
                          callback: (newVal) => setSummary(newVal),
                        })
                      }
                      title="Rewrite summary with AI Copilot"
                    >
                      <Sparkles size={12} />
                      <span>AI Rewrite</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Brief 2-4 sentence summary highlighting your core skills, years of experience, and highest-impact career accomplishments..."
                  />
                  <div className="field-hint">
                    Highlight quantifiable achievements and target keywords.
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Section 3: Work Experience */}
          <section className="accordion-section">
            <button
              type="button"
              className="accordion-header"
              onClick={() => toggleSection('experience')}
              aria-expanded={activeSection === 'experience'}
            >
              <div className="accordion-header-left">
                <Briefcase size={16} className="accordion-icon" />
                <span className="accordion-title">
                  Work Experience {experience.length > 0 && `(${experience.length})`}
                </span>
              </div>
              {activeSection === 'experience' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {activeSection === 'experience' && (
              <div className="accordion-body">
                {experience.map((exp, index) => (
                  <div key={exp.id} className="entry-card-editor">
                    <div className="entry-card-header">
                      <span className="entry-card-number">#{index + 1}</span>
                      <span className="entry-card-title-preview">
                        {exp.title || exp.company
                          ? `${exp.title || 'Role'} at ${exp.company || 'Company'}`
                          : 'New Position'}
                      </span>
                      <button
                        type="button"
                        className="btn-icon-danger"
                        onClick={() => removeExperience(exp.id)}
                        title="Delete position"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Job Title</label>
                        <input
                          type="text"
                          value={exp.title}
                          onChange={(e) => updateExperience(exp.id, 'title', e.target.value)}
                          placeholder="e.g. Lead Software Engineer"
                        />
                      </div>
                      <div className="form-group">
                        <label>Company / Organization</label>
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                          placeholder="e.g. Google, Stripe"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Location</label>
                        <input
                          type="text"
                          value={exp.location}
                          onChange={(e) => updateExperience(exp.id, 'location', e.target.value)}
                          placeholder="e.g. San Francisco, CA or Remote"
                        />
                      </div>
                      <div className="form-group">
                        <label>Start Date</label>
                        <input
                          type="text"
                          value={exp.startDate}
                          onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                          placeholder="e.g. Jan 2022"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>End Date</label>
                        <input
                          type="text"
                          value={exp.endDate}
                          onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                          disabled={exp.current}
                          placeholder={exp.current ? 'Present' : 'e.g. Present or Dec 2024'}
                        />
                      </div>
                      <div className="form-group checkbox-group">
                        <label className="checkbox-label">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.current)}
                            onChange={(e) => updateExperience(exp.id, 'current', e.target.checked)}
                          />
                          <span>Currently work here</span>
                        </label>
                      </div>
                    </div>

                    <div className="form-group">
                      <div className="label-with-ai">
                        <label>Bullet Points &amp; Accomplishments</label>
                        <div className="ai-btn-group">
                          <button
                            type="button"
                            className="btn-ai-sparkle-sm"
                            onClick={() =>
                              openAiCopilot({
                                mode: 'rewrite',
                                sectionType: 'experience_bullet',
                                text: exp.description,
                                label: `Experience: ${exp.title || exp.company || 'Position'}`,
                                callback: (newVal) => updateExperience(exp.id, 'description', newVal),
                              })
                            }
                            title="Rewrite bullet points with AI Copilot"
                          >
                            <Sparkles size={12} />
                            <span>AI Rewrite</span>
                          </button>
                          <button
                            type="button"
                            className="btn-ai-sparkle-sm btn-ai-quantify"
                            onClick={() =>
                              openAiCopilot({
                                mode: 'quantify',
                                sectionType: 'experience_bullet',
                                text: exp.description,
                                label: `Quantify: ${exp.title || exp.company || 'Position'}`,
                                callback: (newVal) => updateExperience(exp.id, 'description', newVal),
                              })
                            }
                            title="Quantify metrics grounded in facts"
                          >
                            <Sparkles size={12} />
                            <span>Quantify</span>
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={4}
                        value={exp.description}
                        onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
                        placeholder="• Architected microservices reducing latency by 40%&#10;• Led cross-functional team of 6 engineers to launch core product&#10;• Automated deployment pipeline cutting build time from 40m to 5m"
                      />
                      <div className="field-hint">Enter one bullet point per line.</div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-secondary btn-block add-entry-btn"
                  onClick={addExperience}
                >
                  <Plus size={15} />
                  <span>Add Work Experience</span>
                </button>
              </div>
            )}
          </section>

          {/* Section 4: Projects */}
          <section className="accordion-section">
            <button
              type="button"
              className="accordion-header"
              onClick={() => toggleSection('projects')}
              aria-expanded={activeSection === 'projects'}
            >
              <div className="accordion-header-left">
                <FolderGit2 size={16} className="accordion-icon" />
                <span className="accordion-title">
                  Key Projects {projects.length > 0 && `(${projects.length})`}
                </span>
              </div>
              {activeSection === 'projects' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {activeSection === 'projects' && (
              <div className="accordion-body">
                {projects.map((proj, index) => (
                  <div key={proj.id} className="entry-card-editor">
                    <div className="entry-card-header">
                      <span className="entry-card-number">#{index + 1}</span>
                      <span className="entry-card-title-preview">
                        {proj.name || 'New Project'}
                      </span>
                      <button
                        type="button"
                        className="btn-icon-danger"
                        onClick={() => removeProject(proj.id)}
                        title="Delete project"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Project Name</label>
                        <input
                          type="text"
                          value={proj.name}
                          onChange={(e) => updateProject(proj.id, 'name', e.target.value)}
                          placeholder="e.g. Distributed Task Queue"
                        />
                      </div>
                      <div className="form-group">
                        <label>Role / Subtitle</label>
                        <input
                          type="text"
                          value={proj.role}
                          onChange={(e) => updateProject(proj.id, 'role', e.target.value)}
                          placeholder="e.g. Creator & Lead Developer"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Technologies Used</label>
                        <input
                          type="text"
                          value={proj.techStack}
                          onChange={(e) => updateProject(proj.id, 'techStack', e.target.value)}
                          placeholder="e.g. Python, FastAPI, Redis, Docker"
                        />
                      </div>
                      <div className="form-group">
                        <label>Project Link / Repo URL</label>
                        <input
                          type="url"
                          value={proj.link}
                          onChange={(e) => updateProject(proj.id, 'link', e.target.value)}
                          placeholder="https://github.com/..."
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <div className="label-with-ai">
                        <label>Accomplishments / Description</label>
                        <button
                          type="button"
                          className="btn-ai-sparkle-sm"
                          onClick={() =>
                            openAiCopilot({
                              mode: 'rewrite',
                              sectionType: 'project_description',
                              text: proj.description,
                              label: `Project: ${proj.name || 'Project'}`,
                              callback: (newVal) => updateProject(proj.id, 'description', newVal),
                            })
                          }
                          title="Rewrite project description with AI Copilot"
                        >
                          <Sparkles size={12} />
                          <span>AI Rewrite</span>
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={proj.description}
                        onChange={(e) => updateProject(proj.id, 'description', e.target.value)}
                        placeholder="• Built high-performance async message broker handling 50k events/sec&#10;• Implemented automated integration tests with 95% coverage"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-secondary btn-block add-entry-btn"
                  onClick={addProject}
                >
                  <Plus size={15} />
                  <span>Add Project</span>
                </button>
              </div>
            )}
          </section>

          {/* Section 5: Education */}
          <section className="accordion-section">
            <button
              type="button"
              className="accordion-header"
              onClick={() => toggleSection('education')}
              aria-expanded={activeSection === 'education'}
            >
              <div className="accordion-header-left">
                <GraduationCap size={16} className="accordion-icon" />
                <span className="accordion-title">
                  Education {education.length > 0 && `(${education.length})`}
                </span>
              </div>
              {activeSection === 'education' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {activeSection === 'education' && (
              <div className="accordion-body">
                {education.map((edu, index) => (
                  <div key={edu.id} className="entry-card-editor">
                    <div className="entry-card-header">
                      <span className="entry-card-number">#{index + 1}</span>
                      <span className="entry-card-title-preview">
                        {edu.school || edu.degree
                          ? `${edu.degree || 'Degree'} - ${edu.school || 'University'}`
                          : 'New Education'}
                      </span>
                      <button
                        type="button"
                        className="btn-icon-danger"
                        onClick={() => removeEducation(edu.id)}
                        title="Delete education"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Degree</label>
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
                          placeholder="e.g. B.S. Computer Science"
                        />
                      </div>
                      <div className="form-group">
                        <label>Field of Study (Optional)</label>
                        <input
                          type="text"
                          value={edu.field}
                          onChange={(e) => updateEducation(edu.id, 'field', e.target.value)}
                          placeholder="e.g. Artificial Intelligence"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>University / School</label>
                        <input
                          type="text"
                          value={edu.school}
                          onChange={(e) => updateEducation(edu.id, 'school', e.target.value)}
                          placeholder="e.g. University of California, Berkeley"
                        />
                      </div>
                      <div className="form-group">
                        <label>Graduation Year / Date</label>
                        <input
                          type="text"
                          value={edu.graduationDate}
                          onChange={(e) => updateEducation(edu.id, 'graduationDate', e.target.value)}
                          placeholder="e.g. May 2022"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Location</label>
                        <input
                          type="text"
                          value={edu.location}
                          onChange={(e) => updateEducation(edu.id, 'location', e.target.value)}
                          placeholder="e.g. Berkeley, CA"
                        />
                      </div>
                      <div className="form-group">
                        <label>GPA / Honors (Optional)</label>
                        <input
                          type="text"
                          value={edu.gpa}
                          onChange={(e) => updateEducation(edu.id, 'gpa', e.target.value)}
                          placeholder="e.g. 3.9 / 4.0, Magna Cum Laude"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-secondary btn-block add-entry-btn"
                  onClick={addEducation}
                >
                  <Plus size={15} />
                  <span>Add Education</span>
                </button>
              </div>
            )}
          </section>

          {/* Section 6: Skills */}
          <section className="accordion-section">
            <button
              type="button"
              className="accordion-header"
              onClick={() => toggleSection('skills')}
              aria-expanded={activeSection === 'skills'}
            >
              <div className="accordion-header-left">
                <Wrench size={16} className="accordion-icon" />
                <span className="accordion-title">
                  Skills &amp; Competencies {skills.length > 0 && `(${skills.length})`}
                </span>
              </div>
              {activeSection === 'skills' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {activeSection === 'skills' && (
              <div className="accordion-body">
                {skills.map((skillGroup, index) => (
                  <div key={skillGroup.id} className="entry-card-editor">
                    <div className="entry-card-header">
                      <span className="entry-card-number">#{index + 1}</span>
                      <span className="entry-card-title-preview">
                        {skillGroup.category || 'Skill Category'}
                      </span>
                      <button
                        type="button"
                        className="btn-icon-danger"
                        onClick={() => removeSkillCategory(skillGroup.id)}
                        title="Delete skill category"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="form-group">
                      <label>Category Label</label>
                      <input
                        type="text"
                        value={skillGroup.category}
                        onChange={(e) => updateSkillCategory(skillGroup.id, 'category', e.target.value)}
                        placeholder="e.g. Programming Languages, Cloud, Frameworks"
                      />
                    </div>

                    <div className="form-group">
                      <label>Skills List (comma-separated)</label>
                      <input
                        type="text"
                        value={skillGroup.items}
                        onChange={(e) => updateSkillCategory(skillGroup.id, 'items', e.target.value)}
                        placeholder="e.g. Python, TypeScript, React, PostgreSQL, Docker"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-secondary btn-block add-entry-btn"
                  onClick={addSkillCategory}
                >
                  <Plus size={15} />
                  <span>Add Skill Group</span>
                </button>
              </div>
            )}
          </section>
        </aside>

        {/* Right Side: Live A4 Preview Canvas */}
        <main
          className={`editor-preview-container resume-print-container ${mobileTab === 'preview' ? 'mobile-visible' : 'mobile-hidden'}`}
        >
          {/* Zoom & View Controls */}
          <div className="preview-controls-bar hide-print">
            <div className="preview-status-indicator">
              <span className={`status-dot ${saveStatus}`} />
              <span className="status-label">
                {saveStatus === 'saved'
                  ? `Saved ${lastSaved ? `at ${formatTime(lastSaved)}` : ''}`
                  : saveStatus === 'saving'
                  ? 'Saving changes...'
                  : saveStatus === 'unsaved'
                  ? 'Unsaved changes'
                  : 'Save failed'}
              </span>
            </div>

            <div className="zoom-controls-group">
              <button
                type="button"
                className="zoom-btn"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
                title="Zoom Out"
              >
                <ZoomOut size={14} />
              </button>
              <span className="zoom-percentage">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="zoom-btn"
                onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                title="Zoom In"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                className="zoom-btn"
                onClick={() => setZoom(0.95)}
                title="Reset Zoom"
              >
                <RotateCcw size={13} />
              </button>
            </div>
          </div>

          {/* Render A4 Page Sheet */}
          <div className="preview-canvas-wrapper resume-print-root">
            <ResumePreview
              resumeData={currentResumeData}
              template={template}
              zoom={zoom}
            />
          </div>
        </main>
      </div>

      {/* Public Share & Privacy Controls Modal */}
      {shareModalOpen && (
        <div className="modal-backdrop" onClick={() => setShareModalOpen(false)}>
          <div className="modal-card share-dialog-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-icon">
                <Globe size={20} className="text-ai-red" />
              </div>
              <div>
                <h3 className="modal-title">Public Resume Sharing</h3>
                <p className="modal-subtitle">
                  Create a public profile link for recruiters and hiring managers
                </p>
              </div>
            </div>

            <div className="modal-body">
              {shareFeedback && (
                <div className={`share-feedback-banner ${isPublic ? 'success' : 'info'}`}>
                  <span>{shareFeedback}</span>
                </div>
              )}

              <div className="share-status-block">
                <div className="status-indicator-row">
                  <div className="status-label-group">
                    {isPublic ? (
                      <span className="badge badge-success">
                        <Globe size={12} /> Published
                      </span>
                    ) : (
                      <span className="badge badge-private">
                        <Lock size={12} /> Private (Default)
                      </span>
                    )}
                    <span className="status-description">
                      {isPublic
                        ? 'Anyone with the secret link can view this profile.'
                        : 'Only you can view or edit this resume.'}
                    </span>
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${isPublic ? 'btn-danger' : 'btn-primary'}`}
                    onClick={handleTogglePublish}
                    disabled={shareLoading}
                  >
                    {shareLoading ? (
                      <span className="spinner-sm" />
                    ) : isPublic ? (
                      <span>Revoke Access (Make Private)</span>
                    ) : (
                      <span>Publish Web Profile</span>
                    )}
                  </button>
                </div>

                {isPublic && publicSlug && (
                  <div className="share-link-group">
                    <label className="share-label">Public Profile URL</label>
                    <div className="share-url-box">
                      <input
                        type="text"
                        readOnly
                        value={`${window.location.origin}/p/${publicSlug}`}
                        className="share-url-input"
                      />
                      <button
                        type="button"
                        className={`btn btn-secondary btn-sm ${copiedLink ? 'copied' : ''}`}
                        onClick={handleCopyPublicLink}
                      >
                        <Copy size={13} />
                        <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                      </button>
                      <a
                        href={`/p/${publicSlug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        <ExternalLink size={13} />
                        <span>Preview</span>
                      </a>
                    </div>
                    {publicViewCount > 0 && (
                      <div className="view-count-text">
                        <span>Total Views: {publicViewCount}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="share-privacy-note">
                  <ShieldCheck size={14} className="text-secondary" />
                  <span>
                    Privacy Protection: Resumes are never published automatically without your explicit consent. You can disable public access at any time.
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShareModalOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gemini AI Copilot Modal */}
      <AiCopilotModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        aiStatus={aiStatus}
        initialMode={aiModalProps.mode}
        initialSectionType={aiModalProps.sectionType}
        initialText={aiModalProps.text}
        targetRole={targetJob}
        targetLabel={aiModalProps.targetLabel}
        onApply={(newText) => {
          if (aiModalProps.callback) {
            aiModalProps.callback(newText);
            setSaveStatus('unsaved');
            setSaveMessage('AI suggestions applied! Remember to save changes.');
            setTimeout(() => setSaveMessage(''), 4000);
          }
        }}
      />
    </div>
  );
}
