import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  Sparkles,
  CheckCircle2,
  FileText,
  Mail,
  UserCheck,
  Upload,
  Copy,
  Check,
  AlertCircle,
  Printer,
} from 'lucide-react';
import LinkedinIcon from '../components/LinkedinIcon';

export default function AiWritingToolsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeTool = searchParams.get('tool') || 'grammar';
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);

  // Tool 1: Grammar State
  const [grammarText, setGrammarText] = useState('');
  const [grammarContext, setGrammarContext] = useState('resume');
  const [grammarLoading, setGrammarLoading] = useState(false);
  const [grammarResult, setGrammarResult] = useState(null);
  const [grammarError, setGrammarError] = useState('');

  // Tool 2: Summary State
  const [summaryRole, setSummaryRole] = useState('');
  const [summaryExp, setSummaryExp] = useState('');
  const [summaryText, setSummaryText] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState(null);
  const [summaryError, setSummaryError] = useState('');

  // Tool 3: Cover Letter State
  const [clCompany, setClCompany] = useState('');
  const [clRole, setClRole] = useState('');
  const [clManager, setClManager] = useState('');
  const [clTone, setClTone] = useState('confident_professional');
  const [clJobDesc, setClJobDesc] = useState('');
  const [clResumeText, setClResumeText] = useState('');
  const [clLoading, setClLoading] = useState(false);
  const [clResult, setClResult] = useState(null);
  const [clError, setClError] = useState('');

  // Tool 4: Job Application Email State
  const [emailType, setEmailType] = useState('application');
  const [emailCompany, setEmailCompany] = useState('');
  const [emailRole, setEmailRole] = useState('');
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailHook, setEmailHook] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailResult, setEmailResult] = useState(null);
  const [emailError, setEmailError] = useState('');

  // Tool 5: LinkedIn State
  const [liRole, setLiRole] = useState('');
  const [liHeadline, setLiHeadline] = useState('');
  const [liAbout, setLiAbout] = useState('');
  const [liLoading, setLiLoading] = useState(false);
  const [liResult, setLiResult] = useState(null);
  const [liError, setLiError] = useState('');

  // Tool 6: Bio State
  const [bioName, setBioName] = useState('');
  const [bioRole, setBioRole] = useState('');
  const [bioHighlights, setBioHighlights] = useState('');
  const [bioPerspective, setBioPerspective] = useState('third_person');
  const [bioLoading, setBioLoading] = useState(false);
  const [bioResult, setBioResult] = useState(null);
  const [bioError, setBioError] = useState('');

  // Tool 7: Bullet Improver State
  const [bulletText, setBulletText] = useState('');
  const [bulletRole, setBulletRole] = useState('');
  const [bulletDomain, setBulletDomain] = useState('');
  const [bulletLoading, setBulletLoading] = useState(false);
  const [bulletResult, setBulletResult] = useState(null);
  const [bulletError, setBulletError] = useState('');

  // Tool 8: Parser State
  const [parseFile, setParseFile] = useState(null);
  const [parseLoading, setParseLoading] = useState(false);
  const [parseResult, setParseResult] = useState(null);
  const [parseError, setParseError] = useState('');
  const [createFromParseLoading, setCreateFromParseLoading] = useState(false);

  // Switch active writing tool
  const switchTool = (id) => {
    setSearchParams({ tool: id });
  };

  // Load user resumes for quick import
  useEffect(() => {
    let ignore = false;
    api.resumes
      .list()
      .then((data) => {
        if (!ignore && Array.isArray(data)) {
          setResumes(data);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const handleCopy = (key, text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Helper to extract plain text from resume object
  const extractResumeDataText = useCallback((resumeData) => {
    if (!resumeData) return '';
    const parts = [];
    if (resumeData.summary) parts.push(`SUMMARY:\n${resumeData.summary}`);
    if (Array.isArray(resumeData.experience)) {
      parts.push(
        'EXPERIENCE:\n' +
          resumeData.experience
            .map(
              (e) =>
                `${e.title || ''} at ${e.company || ''} (${e.startDate || ''} - ${e.endDate || ''})\n${e.description || ''}`
            )
            .join('\n\n')
      );
    }
    if (Array.isArray(resumeData.skills)) {
      parts.push(
        'SKILLS:\n' +
          resumeData.skills.map((s) => `${s.category || 'Skills'}: ${s.items || ''}`).join('\n')
      );
    }
    return parts.join('\n\n');
  }, []);

  const handleImportResume = (resumeId, targetSetter) => {
    setSelectedResumeId(resumeId);
    const found = resumes.find((r) => String(r.id) === String(resumeId));
    if (found) {
      const text = extractResumeDataText(found.resume_data);
      targetSetter(text);
      if (found.target_job && !summaryRole) setSummaryRole(found.target_job);
      if (found.target_job && !clRole) setClRole(found.target_job);
      if (found.target_job && !liRole) setLiRole(found.target_job);
    }
  };

  // 1. Grammar Submit
  const handleGrammarSubmit = async (e) => {
    e.preventDefault();
    if (!grammarText.trim()) return;
    setGrammarLoading(true);
    setGrammarError('');
    try {
      const res = await api.ai.grammarCheck(grammarText, grammarContext);
      setGrammarResult(res);
    } catch (err) {
      setGrammarError(err.message || 'Grammar inspection failed. Please check AI configuration.');
    } finally {
      setGrammarLoading(false);
    }
  };

  // 2. Summary Submit
  const handleSummarySubmit = async (e) => {
    e.preventDefault();
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const payload = {
        target_role: summaryRole.trim() || undefined,
        years_of_experience: summaryExp.trim() || undefined,
        resume_text: summaryText.trim() || undefined,
        resume_id: selectedResumeId ? Number(selectedResumeId) : undefined,
      };
      const res = await api.ai.generateSummary(payload);
      setSummaryResult(res);
    } catch (err) {
      setSummaryError(err.message || 'Failed to generate summaries. Please try again.');
    } finally {
      setSummaryLoading(false);
    }
  };

  // 3. Cover Letter Submit
  const handleCoverLetterSubmit = async (e) => {
    e.preventDefault();
    if (!clJobDesc.trim() || !clCompany.trim() || !clRole.trim()) return;
    setClLoading(true);
    setClError('');
    try {
      const payload = {
        company_name: clCompany.trim(),
        job_title: clRole.trim(),
        hiring_manager: clManager.trim() || undefined,
        tone: clTone,
        job_description: clJobDesc.trim(),
        resume_text: clResumeText.trim() || undefined,
        resume_id: selectedResumeId ? Number(selectedResumeId) : undefined,
      };
      const res = await api.ai.coverLetter(payload);
      setClResult(res);
    } catch (err) {
      setClError(err.message || 'Failed to draft cover letter. Please verify inputs.');
    } finally {
      setClLoading(false);
    }
  };

  // 4. Job Application Email Submit
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!emailCompany.trim() || !emailRole.trim()) return;
    setEmailLoading(true);
    setEmailError('');
    try {
      const payload = {
        email_type: emailType,
        company_name: emailCompany.trim(),
        job_title: emailRole.trim(),
        recipient_name: emailRecipient.trim() || undefined,
        key_hook: emailHook.trim() || undefined,
        resume_id: selectedResumeId ? Number(selectedResumeId) : undefined,
      };
      const res = await api.ai.jobEmail(payload);
      setEmailResult(res);
    } catch (err) {
      setEmailError(err.message || 'Failed to draft email.');
    } finally {
      setEmailLoading(false);
    }
  };

  // 5. LinkedIn Submit
  const handleLinkedInSubmit = async (e) => {
    e.preventDefault();
    if (!liRole.trim()) return;
    setLiLoading(true);
    setLiError('');
    try {
      const payload = {
        target_role: liRole.trim(),
        current_headline: liHeadline.trim() || undefined,
        current_about: liAbout.trim() || undefined,
        resume_id: selectedResumeId ? Number(selectedResumeId) : undefined,
      };
      const res = await api.ai.optimizeLinkedIn(payload);
      setLiResult(res);
    } catch (err) {
      setLiError(err.message || 'LinkedIn optimization failed.');
    } finally {
      setLiLoading(false);
    }
  };

  // 6. Bio Submit
  const handleBioSubmit = async (e) => {
    e.preventDefault();
    if (!bioName.trim() || !bioRole.trim() || !bioHighlights.trim()) return;
    setBioLoading(true);
    setBioError('');
    try {
      const payload = {
        full_name: bioName.trim(),
        current_role: bioRole.trim(),
        background_highlights: bioHighlights.trim(),
        perspective: bioPerspective,
      };
      const res = await api.ai.generateBio(payload);
      setBioResult(res);
    } catch (err) {
      setBioError(err.message || 'Bio generation failed.');
    } finally {
      setBioLoading(false);
    }
  };

  // 7. Bullet Improver Submit
  const handleBulletSubmit = async (e) => {
    e.preventDefault();
    if (!bulletText.trim()) return;
    setBulletLoading(true);
    setBulletError('');
    try {
      const payload = {
        bullet_text: bulletText.trim(),
        target_role: bulletRole.trim() || undefined,
        industry_or_domain: bulletDomain.trim() || undefined,
      };
      const res = await api.ai.improveBullet(payload);
      setBulletResult(res);
    } catch (err) {
      setBulletError(err.message || 'Bullet improvement failed.');
    } finally {
      setBulletLoading(false);
    }
  };

  // 8. Parser Submit
  const handleParseFileSubmit = async (e) => {
    e.preventDefault();
    if (!parseFile) return;
    setParseLoading(true);
    setParseError('');
    try {
      const res = await api.resumes.parseUpload(parseFile);
      setParseResult(res);
    } catch (err) {
      setParseError(err.message || 'Failed to parse resume file.');
    } finally {
      setParseLoading(false);
    }
  };

  // Create new resume from parsed data
  const handleCreateFromParsed = async () => {
    if (!parseResult || !parseResult.resume_data) return;
    setCreateFromParseLoading(true);
    try {
      const candidateName = parseResult.resume_data.personal?.fullName || 'Imported Resume';
      const created = await api.resumes.create({
        title: `${candidateName} (Parsed)`,
        target_job: parseResult.resume_data.personal?.headline || null,
        resume_data: parseResult.resume_data,
      });
      navigate(`/editor/${created.id}`);
    } catch (err) {
      setParseError(err.message || 'Failed to create resume from parsed data.');
      setCreateFromParseLoading(false);
    }
  };

  const toolTabs = [
    { id: 'grammar', label: 'Grammar Checker', icon: CheckCircle2 },
    { id: 'summary', label: 'Summary Generator', icon: UserCheck },
    { id: 'cover_letter', label: 'Cover Letter', icon: FileText },
    { id: 'email', label: 'Application Emails', icon: Mail },
    { id: 'linkedin', label: 'LinkedIn Optimizer', icon: LinkedinIcon },
    { id: 'bio', label: 'Bio Generator', icon: UserCheck },
    { id: 'bullet', label: 'Bullet Improver', icon: Sparkles },
    { id: 'parser', label: 'Document Parser', icon: Upload },
  ];

  return (
    <div className="ai-writing-page">
      <div className="ai-writing-container">
        {/* Navigation Breadcrumb */}
        <div className="ai-writing-top-nav">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigate('/tools')}
          >
            ← Back to Tools Dashboard
          </button>
          <div className="ai-suite-badge">
            <Sparkles size={14} className="text-ai-red" />
            <span>AI Writing &amp; Document Intelligence</span>
          </div>
        </div>

        {/* Tab Selection Strip */}
        <div className="ai-tabs-strip" role="tablist">
          {toolTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTool === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`ai-tab-btn ${isActive ? 'active' : ''}`}
                onClick={() => switchTool(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ============================================================= */}
        {/* TAB 1: GRAMMAR CHECKER & PROOFREADER */}
        {/* ============================================================= */}
        {activeTool === 'grammar' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>Resume Grammar &amp; Clarity Proofreader</h2>
              <p>
                Detect spelling errors, grammatical mistakes, passive voice, and phrasing issues.
                Grounded in professional career writing standards.
              </p>
            </div>

            <form onSubmit={handleGrammarSubmit} className="ai-form-card">
              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="grammar-text">Content to Proofread</label>
                  {resumes.length > 0 && (
                    <select
                      className="inline-select"
                      value={selectedResumeId}
                      onChange={(e) => handleImportResume(e.target.value, setGrammarText)}
                      aria-label="Import from saved resume"
                    >
                      <option value="">-- Import from Saved Resume --</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <textarea
                  id="grammar-text"
                  className="form-textarea"
                  rows={6}
                  value={grammarText}
                  onChange={(e) => setGrammarText(e.target.value)}
                  placeholder="Paste resume experience bullets, executive summary, or cover letter paragraphs to proofread..."
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group" style={{ maxWidth: '280px' }}>
                  <label htmlFor="grammar-context">Document Context</label>
                  <select
                    id="grammar-context"
                    className="form-select"
                    value={grammarContext}
                    onChange={(e) => setGrammarContext(e.target.value)}
                  >
                    <option value="resume">Resume / CV</option>
                    <option value="cover_letter">Cover Letter</option>
                    <option value="general">Professional Correspondence</option>
                  </select>
                </div>

                <div className="form-actions-inline">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={grammarLoading || !grammarText.trim()}
                  >
                    {grammarLoading ? (
                      <>
                        <span className="spinner-sm" />
                        <span>Proofreading...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>Inspect &amp; Correct</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {grammarError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{grammarError}</span>
              </div>
            )}

            {grammarResult && (
              <div className="ai-result-card">
                <div className="result-card-header">
                  <div>
                    <h3>Proofreading Assessment</h3>
                    <p className="meta-text">
                      {grammarResult.issues_count === 0
                        ? 'Zero grammatical issues detected. Pristine professional writing.'
                        : `Identified ${grammarResult.issues_count} improvement opportunities.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleCopy('grammar-corrected', grammarResult.corrected_text)}
                  >
                    {copiedKey === 'grammar-corrected' ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedKey === 'grammar-corrected' ? 'Copied' : 'Copy Corrected Text'}</span>
                  </button>
                </div>

                <div className="assessment-box">
                  <p>{grammarResult.overall_quality_assessment}</p>
                </div>

                {grammarResult.issues.length > 0 && (
                  <div className="issues-list">
                    <h4>Detailed Refinements</h4>
                    {grammarResult.issues.map((issue, idx) => (
                      <div key={idx} className="issue-item">
                        <span className={`issue-tag ${issue.issue_type}`}>{issue.issue_type}</span>
                        <div className="issue-content">
                          <p className="original-segment">
                            Original: <s>{issue.original_segment}</s>
                          </p>
                          <p className="suggested-segment">
                            Suggestion: <strong>{issue.suggestion}</strong>
                          </p>
                          <p className="issue-explanation">{issue.explanation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="corrected-text-preview">
                  <h4>Full Corrected Document</h4>
                  <pre>{grammarResult.corrected_text}</pre>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 2: RESUME SUMMARY GENERATOR */}
        {/* ============================================================= */}
        {activeTool === 'summary' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>Professional Resume Summary Generator</h2>
              <p>
                Generate 3 distinct, high-impact summary options (Executive, Metrics-Driven, and
                Technical) grounded strictly in your real career background.
              </p>
            </div>

            <form onSubmit={handleSummarySubmit} className="ai-form-card">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="summary-role">Target Role</label>
                  <input
                    id="summary-role"
                    type="text"
                    className="form-input"
                    value={summaryRole}
                    onChange={(e) => setSummaryRole(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer / VP of Product"
                    required
                  />
                </div>
                <div className="form-group" style={{ maxWidth: '240px' }}>
                  <label htmlFor="summary-exp">Years of Experience</label>
                  <input
                    id="summary-exp"
                    type="text"
                    className="form-input"
                    value={summaryExp}
                    onChange={(e) => setSummaryExp(e.target.value)}
                    placeholder="e.g. 7+ years"
                  />
                </div>
              </div>

              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="summary-text">Resume Background &amp; Highlights</label>
                  {resumes.length > 0 && (
                    <select
                      className="inline-select"
                      value={selectedResumeId}
                      onChange={(e) => handleImportResume(e.target.value, setSummaryText)}
                      aria-label="Import resume background"
                    >
                      <option value="">-- Import from Saved Resume --</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <textarea
                  id="summary-text"
                  className="form-textarea"
                  rows={5}
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  placeholder="Paste background highlights, key technical accomplishments, or import from your saved profile..."
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={summaryLoading || !summaryRole.trim()}
              >
                {summaryLoading ? (
                  <>
                    <span className="spinner-sm" />
                    <span>Generating Options...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Generate Grounded Summaries</span>
                  </>
                )}
              </button>
            </form>

            {summaryError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{summaryError}</span>
              </div>
            )}

            {summaryResult && (
              <div className="ai-result-grid">
                {summaryResult.options.map((opt, idx) => (
                  <div key={idx} className="summary-option-card">
                    <div className="option-header">
                      <span className="option-tone-chip">{opt.tone}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleCopy(`summary-${idx}`, opt.summary_text)}
                        title="Copy summary"
                      >
                        {copiedKey === `summary-${idx}` ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                        <span>{copiedKey === `summary-${idx}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="summary-body">{opt.summary_text}</p>
                    <span className="target-audience">Target: {opt.target_audience}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 3: COVER LETTER GENERATOR */}
        {/* ============================================================= */}
        {activeTool === 'cover_letter' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>Targeted Cover Letter Generator</h2>
              <p>
                Draft an authentic, company-specific cover letter connecting your verified
                achievements to the hiring manager&apos;s exact requirements.
              </p>
            </div>

            <form onSubmit={handleCoverLetterSubmit} className="ai-form-card">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="cl-company">Company Name</label>
                  <input
                    id="cl-company"
                    type="text"
                    className="form-input"
                    value={clCompany}
                    onChange={(e) => setClCompany(e.target.value)}
                    placeholder="e.g. Stripe, Datadog, Snowflake"
                    required
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="cl-role">Target Job Title</label>
                  <input
                    id="cl-role"
                    type="text"
                    className="form-input"
                    value={clRole}
                    onChange={(e) => setClRole(e.target.value)}
                    placeholder="e.g. Senior Infrastructure Engineer"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="cl-manager">Hiring Manager / Team (Optional)</label>
                  <input
                    id="cl-manager"
                    type="text"
                    className="form-input"
                    value={clManager}
                    onChange={(e) => setClManager(e.target.value)}
                    placeholder="e.g. Platform Engineering Hiring Team"
                  />
                </div>
                <div className="form-group" style={{ maxWidth: '280px' }}>
                  <label htmlFor="cl-tone">Voice &amp; Tone</label>
                  <select
                    id="cl-tone"
                    className="form-select"
                    value={clTone}
                    onChange={(e) => setClTone(e.target.value)}
                  >
                    <option value="confident_professional">Confident Professional</option>
                    <option value="technical">Engineering &amp; Technical Depth</option>
                    <option value="concise">Concise &amp; Direct</option>
                    <option value="enthusiastic">Enthusiastic &amp; Mission-Driven</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="cl-jobdesc">Target Job Description</label>
                <textarea
                  id="cl-jobdesc"
                  className="form-textarea"
                  rows={4}
                  value={clJobDesc}
                  onChange={(e) => setClJobDesc(e.target.value)}
                  placeholder="Paste the job requirements, responsibilities, and qualifications..."
                  required
                />
              </div>

              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="cl-resume">Your Resume Context</label>
                  {resumes.length > 0 && (
                    <select
                      className="inline-select"
                      value={selectedResumeId}
                      onChange={(e) => handleImportResume(e.target.value, setClResumeText)}
                      aria-label="Import resume for cover letter"
                    >
                      <option value="">-- Import from Saved Resume --</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <textarea
                  id="cl-resume"
                  className="form-textarea"
                  rows={4}
                  value={clResumeText}
                  onChange={(e) => setClResumeText(e.target.value)}
                  placeholder="Paste your resume details or select an existing resume above..."
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={clLoading || !clCompany.trim() || !clRole.trim() || !clJobDesc.trim()}
              >
                {clLoading ? (
                  <>
                    <span className="spinner-sm" />
                    <span>Synthesizing Cover Letter...</span>
                  </>
                ) : (
                  <>
                    <FileText size={16} />
                    <span>Generate Targeted Cover Letter</span>
                  </>
                )}
              </button>
            </form>

            {clError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{clError}</span>
              </div>
            )}

            {clResult && (
              <div className="ai-result-card cover-letter-result">
                <div className="result-card-header">
                  <div>
                    <h3>{clResult.subject_line}</h3>
                    <p className="meta-text">Targeted for {clCompany}</p>
                  </div>
                  <div className="header-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCopy('cover-letter', clResult.full_markdown)}
                    >
                      {copiedKey === 'cover-letter' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === 'cover-letter' ? 'Copied' : 'Copy Letter'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => window.print()}
                      title="Print or Save PDF"
                    >
                      <Printer size={14} />
                      <span>Print / PDF</span>
                    </button>
                  </div>
                </div>

                <div className="cover-letter-sheet">
                  <p className="cl-salutation">{clResult.salutation}</p>
                  <p className="cl-opening">{clResult.opening_paragraph}</p>
                  {clResult.body_paragraphs.map((para, i) => (
                    <p key={i} className="cl-body-para">
                      {para}
                    </p>
                  ))}
                  <p className="cl-closing">{clResult.closing_paragraph}</p>
                  <p className="cl-signoff">
                    {clResult.sign_off}
                    <br />
                    <strong>Candidate</strong>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 4: JOB APPLICATION EMAIL GENERATOR */}
        {/* ============================================================= */}
        {activeTool === 'email' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>Job Application &amp; Outreach Email Generator</h2>
              <p>
                Create high-response subject lines and professional email drafts for applications,
                recruiter follow-ups, referral requests, and interview thank-you notes.
              </p>
            </div>

            <form onSubmit={handleEmailSubmit} className="ai-form-card">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="email-type">Email Intent</label>
                  <select
                    id="email-type"
                    className="form-select"
                    value={emailType}
                    onChange={(e) => setEmailType(e.target.value)}
                  >
                    <option value="application">Initial Job Application Submission</option>
                    <option value="follow_up">Application Status Follow-Up (1-2 Weeks Post)</option>
                    <option value="referral_request">Internal Referral Outreach to Employee</option>
                    <option value="thank_you">Post-Interview Thank You &amp; Alignment</option>
                    <option value="cold_outreach">Cold Outreach to Engineering Hiring Manager</option>
                  </select>
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="email-company">Company</label>
                  <input
                    id="email-company"
                    type="text"
                    className="form-input"
                    value={emailCompany}
                    onChange={(e) => setEmailCompany(e.target.value)}
                    placeholder="e.g. Netflix, Figma, Uber"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="email-role">Target Job Title</label>
                  <input
                    id="email-role"
                    type="text"
                    className="form-input"
                    value={emailRole}
                    onChange={(e) => setEmailRole(e.target.value)}
                    placeholder="e.g. Senior Distributed Systems Engineer"
                    required
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="email-recipient">Recipient Name (Optional)</label>
                  <input
                    id="email-recipient"
                    type="text"
                    className="form-input"
                    value={emailRecipient}
                    onChange={(e) => setEmailRecipient(e.target.value)}
                    placeholder="e.g. Sarah Jenkins / Engineering Lead"
                  />
                </div>
              </div>

              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="email-hook">Specific Angle or Key Hook (Optional)</label>
                  {resumes.length > 0 && (
                    <select
                      className="inline-select"
                      value={selectedResumeId}
                      onChange={(e) => handleImportResume(e.target.value, () => {})}
                      aria-label="Import resume for job email"
                    >
                      <option value="">-- Optional: Attach Saved Resume --</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  id="email-hook"
                  type="text"
                  className="form-input"
                  value={emailHook}
                  onChange={(e) => setEmailHook(e.target.value)}
                  placeholder="e.g. Saw your recent blog on Kafka migration; led a similar 100M msg/day architecture"
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={emailLoading || !emailCompany.trim() || !emailRole.trim()}
              >
                {emailLoading ? (
                  <>
                    <span className="spinner-sm" />
                    <span>Drafting Email...</span>
                  </>
                ) : (
                  <>
                    <Mail size={16} />
                    <span>Generate Email Draft &amp; Subject Lines</span>
                  </>
                )}
              </button>
            </form>

            {emailError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{emailError}</span>
              </div>
            )}

            {emailResult && (
              <div className="ai-result-card">
                <div className="result-card-header">
                  <div>
                    <h3>Subject Line Options</h3>
                    <p className="meta-text">A/B tested phrasing tailored for high open rates</p>
                  </div>
                </div>

                <div className="subject-lines-list">
                  {emailResult.subject_lines.map((subj, idx) => (
                    <div key={idx} className="subject-item">
                      <code>{subj}</code>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleCopy(`subj-${idx}`, subj)}
                      >
                        {copiedKey === `subj-${idx}` ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedKey === `subj-${idx}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  ))}
                </div>

                <div className="email-draft-box">
                  <div className="box-top">
                    <h4>Message Draft</h4>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCopy('email-body', emailResult.email_body)}
                    >
                      {copiedKey === 'email-body' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === 'email-body' ? 'Copied Body' : 'Copy Email Body'}</span>
                    </button>
                  </div>
                  <pre className="email-pre">{emailResult.email_body}</pre>
                </div>

                {emailResult.etiquette_tips && emailResult.etiquette_tips.length > 0 && (
                  <div className="tips-box">
                    <h4>Outreach Best Practices</h4>
                    <ul>
                      {emailResult.etiquette_tips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 5: LINKEDIN PROFILE OPTIMIZER */}
        {/* ============================================================= */}
        {activeTool === 'linkedin' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>LinkedIn Profile &amp; Recruiter SEO Optimizer</h2>
              <p>
                Optimize your LinkedIn headline, About narrative, and algorithm keywords to increase
                inbound recruiter inquiries.
              </p>
            </div>

            <form onSubmit={handleLinkedInSubmit} className="ai-form-card">
              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="li-role">Target Role</label>
                  {resumes.length > 0 && (
                    <select
                      className="inline-select"
                      value={selectedResumeId}
                      onChange={(e) => handleImportResume(e.target.value, () => {})}
                      aria-label="Import resume for LinkedIn optimizer"
                    >
                      <option value="">-- Optional: Attach Saved Resume --</option>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  id="li-role"
                  type="text"
                  className="form-input"
                  value={liRole}
                  onChange={(e) => setLiRole(e.target.value)}
                  placeholder="e.g. Senior Machine Learning Engineer"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="li-headline">Current Headline (Optional)</label>
                <input
                  id="li-headline"
                  type="text"
                  className="form-input"
                  value={liHeadline}
                  onChange={(e) => setLiHeadline(e.target.value)}
                  placeholder="e.g. Software Engineer at TechCorp"
                />
              </div>

              <div className="form-group">
                <label htmlFor="li-about">Current About Section (Optional)</label>
                <textarea
                  id="li-about"
                  className="form-textarea"
                  rows={4}
                  value={liAbout}
                  onChange={(e) => setLiAbout(e.target.value)}
                  placeholder="Paste your current LinkedIn summary or rough notes..."
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={liLoading || !liRole.trim()}
              >
                {liLoading ? (
                  <>
                    <span className="spinner-sm" />
                    <span>Optimizing LinkedIn Presence...</span>
                  </>
                ) : (
                  <>
                    <LinkedinIcon size={16} />
                    <span>Generate LinkedIn Optimization</span>
                  </>
                )}
              </button>
            </form>

            {liError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{liError}</span>
              </div>
            )}

            {liResult && (
              <div className="ai-result-card">
                <h3>Recommended Headline Formulas</h3>
                <div className="headlines-grid">
                  {liResult.headline_options.map((hl, i) => (
                    <div key={i} className="headline-card">
                      <p>{hl}</p>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleCopy(`hl-${i}`, hl)}
                      >
                        {copiedKey === `hl-${i}` ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedKey === `hl-${i}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  ))}
                </div>

                <div className="linkedin-about-box">
                  <div className="box-top">
                    <h4>High-Converting &quot;About&quot; Section</h4>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleCopy('li-about', liResult.optimized_about)}
                    >
                      {copiedKey === 'li-about' ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === 'li-about' ? 'Copied' : 'Copy Summary'}</span>
                    </button>
                  </div>
                  <pre className="about-pre">{liResult.optimized_about}</pre>
                </div>

                {liResult.key_keywords_to_include && (
                  <div className="keywords-strip">
                    <h4>Essential Recruiter Search Keywords</h4>
                    <div className="chips-row">
                      {liResult.key_keywords_to_include.map((kw, i) => (
                        <span key={i} className="kw-chip">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 6: PROFESSIONAL BIO GENERATOR */}
        {/* ============================================================= */}
        {activeTool === 'bio' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>Professional Bio Generator</h2>
              <p>
                Craft executive, speaker, social, and website bios in first- or third-person
                perspectives for different professional contexts.
              </p>
            </div>

            <form onSubmit={handleBioSubmit} className="ai-form-card">
              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="bio-name">Full Name</label>
                  <input
                    id="bio-name"
                    type="text"
                    className="form-input"
                    value={bioName}
                    onChange={(e) => setBioName(e.target.value)}
                    placeholder="e.g. Dr. Jordan Vance"
                    required
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="bio-role">Current Title / Role</label>
                  <input
                    id="bio-role"
                    type="text"
                    className="form-input"
                    value={bioRole}
                    onChange={(e) => setBioRole(e.target.value)}
                    placeholder="e.g. Principal Security Architect"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="bio-perspective">Narrative Perspective</label>
                  <select
                    id="bio-perspective"
                    className="form-select"
                    value={bioPerspective}
                    onChange={(e) => setBioPerspective(e.target.value)}
                  >
                    <option value="third_person">Third Person (He / She / They / Name)</option>
                    <option value="first_person">First Person (I / My / We)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="bio-highlights">Career Background &amp; Passions</label>
                <textarea
                  id="bio-highlights"
                  className="form-textarea"
                  rows={4}
                  value={bioHighlights}
                  onChange={(e) => setBioHighlights(e.target.value)}
                  placeholder="Outline degrees, notable employers, core passions, open source contributions, or industry awards..."
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={bioLoading || !bioName.trim() || !bioRole.trim()}
              >
                {bioLoading ? (
                  <>
                    <span className="spinner-sm" />
                    <span>Synthesizing Bios...</span>
                  </>
                ) : (
                  <>
                    <UserCheck size={16} />
                    <span>Generate Bios</span>
                  </>
                )}
              </button>
            </form>

            {bioError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{bioError}</span>
              </div>
            )}

            {bioResult && (
              <div className="ai-result-grid">
                {bioResult.bios.map((b, idx) => (
                  <div key={idx} className="bio-card">
                    <div className="bio-card-top">
                      <span className="bio-context-tag">{b.context}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleCopy(`bio-${idx}`, b.bio_text)}
                      >
                        {copiedKey === `bio-${idx}` ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedKey === `bio-${idx}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <p className="bio-text">{b.bio_text}</p>
                    <span className="char-count">{b.character_count} characters</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 7: AI RESUME BULLET IMPROVER */}
        {/* ============================================================= */}
        {activeTool === 'bullet' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>AI Resume Bullet Improver</h2>
              <p>
                Upgrade task-oriented bullets into executive achievements using Google&apos;s XYZ
                formula (Accomplished [X] as measured by [Y] by doing [Z]) with active power verbs.
              </p>
            </div>

            <form onSubmit={handleBulletSubmit} className="ai-form-card">
              <div className="form-group">
                <label htmlFor="bullet-input">Original Resume Bullet Point</label>
                <textarea
                  id="bullet-input"
                  className="form-textarea"
                  rows={3}
                  value={bulletText}
                  onChange={(e) => setBulletText(e.target.value)}
                  placeholder="e.g. Worked on the payment processing system and fixed bugs to make it faster."
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group flex-1">
                  <label htmlFor="bullet-role">Target Role (Optional)</label>
                  <input
                    id="bullet-role"
                    type="text"
                    className="form-input"
                    value={bulletRole}
                    onChange={(e) => setBulletRole(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                  />
                </div>
                <div className="form-group flex-1">
                  <label htmlFor="bullet-domain">Industry / Domain</label>
                  <input
                    id="bullet-domain"
                    type="text"
                    className="form-input"
                    value={bulletDomain}
                    onChange={(e) => setBulletDomain(e.target.value)}
                    placeholder="e.g. Fintech / E-Commerce"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={bulletLoading || !bulletText.trim()}
              >
                {bulletLoading ? (
                  <>
                    <span className="spinner-sm" />
                    <span>Rewriting with Action Verbs...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Rewrite Bullet Point</span>
                  </>
                )}
              </button>
            </form>

            {bulletError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{bulletError}</span>
              </div>
            )}

            {bulletResult && (
              <div className="ai-result-card">
                <div className="bullet-critique-row">
                  <div className="critique-col strength">
                    <span className="critique-label">Strengths</span>
                    <p>{bulletResult.strengths_assessment}</p>
                  </div>
                  <div className="critique-col weakness">
                    <span className="critique-label">Areas to Elevate</span>
                    <p>{bulletResult.weaknesses_assessment}</p>
                  </div>
                </div>

                <h4>High-Impact Alternatives</h4>
                <div className="improved-bullets-list">
                  {bulletResult.improved_versions.map((v, i) => (
                    <div key={i} className="bullet-item-card">
                      <div className="bullet-item-top">
                        <span className="bullet-style-chip">{v.style}</span>
                        <span className="verb-chip">Verb: {v.action_verb_used}</span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleCopy(`bullet-${i}`, v.text)}
                        >
                          {copiedKey === `bullet-${i}` ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedKey === `bullet-${i}` ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="bullet-main-text">&bull; {v.text}</p>
                      <p className="bullet-rationale">{v.impact_rationale}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 8: DOCUMENT RESUME PARSER */}
        {/* ============================================================= */}
        {activeTool === 'parser' && (
          <div className="ai-tool-panel">
            <div className="panel-header">
              <h2>AI Resume Document Parser</h2>
              <p>
                Upload any existing PDF or Word (.docx) document to extract structured contact info,
                work history, education, skills, and projects into the ResumeZ format.
              </p>
            </div>

            <form onSubmit={handleParseFileSubmit} className="ai-form-card">
              <div className="upload-dropzone-wrapper">
                <input
                  type="file"
                  id="resume-parse-upload"
                  accept=".pdf,.docx"
                  onChange={(e) => setParseFile(e.target.files?.[0] || null)}
                  className="file-hidden-input"
                />
                <label htmlFor="resume-parse-upload" className="dropzone-label">
                  <Upload size={32} className="dropzone-icon" />
                  <span className="dropzone-title">
                    {parseFile ? parseFile.name : 'Select or drop PDF / DOCX resume'}
                  </span>
                  <span className="dropzone-hint">
                    Maximum 5 MB. Completely parsed in memory; never exposes disk contents.
                  </span>
                </label>
              </div>

              <div className="form-actions-inline" style={{ marginTop: '16px' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={parseLoading || !parseFile}
                >
                  {parseLoading ? (
                    <>
                      <span className="spinner-sm" />
                      <span>Parsing Document with AI...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      <span>Parse Document</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {parseError && (
              <div className="toast-banner error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{parseError}</span>
              </div>
            )}

            {parseResult && parseResult.resume_data && (
              <div className="ai-result-card">
                <div className="result-card-header">
                  <div>
                    <h3>Successfully Parsed {parseResult.filename}</h3>
                    <p className="meta-text">
                      Extracted candidate: &quot;
                      {parseResult.resume_data.personal?.fullName || 'Candidate'}&quot; (
                      {parseResult.word_count} words processed)
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleCreateFromParsed}
                    disabled={createFromParseLoading}
                  >
                    {createFromParseLoading ? (
                      <>
                        <span className="spinner-sm" />
                        <span>Creating Workspace...</span>
                      </>
                    ) : (
                      <>
                        <FileText size={14} />
                        <span>Open in Resume Editor</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="parsed-summary-grid">
                  <div className="parsed-section">
                    <h4>Personal Information</h4>
                    <p>
                      <strong>Name:</strong> {parseResult.resume_data.personal?.fullName || 'N/A'}
                    </p>
                    <p>
                      <strong>Email:</strong> {parseResult.resume_data.personal?.email || 'N/A'}
                    </p>
                    <p>
                      <strong>Phone:</strong> {parseResult.resume_data.personal?.phone || 'N/A'}
                    </p>
                    <p>
                      <strong>Headline:</strong>{' '}
                      {parseResult.resume_data.personal?.headline || 'N/A'}
                    </p>
                  </div>

                  <div className="parsed-section">
                    <h4>Experience ({parseResult.resume_data.experience?.length || 0} entries)</h4>
                    <ul>
                      {parseResult.resume_data.experience?.map((exp, i) => (
                        <li key={i}>
                          <strong>{exp.title}</strong> at {exp.company} ({exp.startDate} -{' '}
                          {exp.endDate})
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="parsed-section">
                    <h4>Education ({parseResult.resume_data.education?.length || 0} entries)</h4>
                    <ul>
                      {parseResult.resume_data.education?.map((edu, i) => (
                        <li key={i}>
                          <strong>{edu.degree}</strong> - {edu.school} ({edu.graduationDate})
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="parsed-section">
                    <h4>Skills Extracted</h4>
                    <p>
                      {parseResult.resume_data.skills?.map((s) => s.items).join(', ') ||
                        'None listed'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
