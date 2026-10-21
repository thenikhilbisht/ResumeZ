import { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  Briefcase,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  XCircle,
  Lightbulb,
  Copy,
  Check,
} from 'lucide-react';

export default function JobMatcherPage() {
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  // Load user resumes
  useEffect(() => {
    let ignore = false;
    api.resumes
      .list()
      .then((data) => {
        if (!ignore && Array.isArray(data)) {
          setResumes(data);
          if (data.length > 0) {
            setSelectedResumeId(String(data[0].id));
          }
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const handleMatchSubmit = async (e) => {
    e.preventDefault();
    if (!jobDescription.trim()) {
      setError('Please provide a target job description to match against.');
      return;
    }
    if (!selectedResumeId && !resumeText.trim()) {
      setError('Please select a saved resume or paste your resume content.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        job_description: jobDescription.trim(),
        resume_id: selectedResumeId ? Number(selectedResumeId) : undefined,
        resume_text: !selectedResumeId ? resumeText.trim() : undefined,
      };
      const res = await api.ai.jobFit(payload);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Job alignment analysis failed. Please verify inputs.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyRecommendations = () => {
    if (!result || !result.recommendations) return;
    const text = result.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="job-matcher-page">
      <div className="job-matcher-container">
        {/* Header */}
        <div className="job-matcher-header">
          <div className="tools-badge-chip">
            <Briefcase size={14} className="badge-sparkle-icon" />
            <span>Target Requisition Intelligence</span>
          </div>
          <h1>Job Description Matcher &amp; Skills Gap Analysis</h1>
          <p>
            Perform an alignment audit between your verifiable experience and a specific job
            posting. Detect demonstrated qualifications, transferable strengths, and missing skills.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleMatchSubmit} className="job-matcher-form-card">
          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="resume-picker">Select Candidate Resume</label>
              <select
                id="resume-picker"
                className="form-select"
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
              >
                <option value="">-- Or paste text below --</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} {r.target_job ? `(${r.target_job})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!selectedResumeId && (
            <div className="form-group">
              <label htmlFor="resume-text-input">Candidate Resume Content</label>
              <textarea
                id="resume-text-input"
                className="form-textarea"
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume content, experience bullets, and skills here..."
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="job-description-input">Target Job Requisition / Description</label>
            <textarea
              id="job-description-input"
              className="form-textarea"
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description, requirements, core tech stack, and responsibilities..."
              required
            />
          </div>

          <div className="form-actions-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !jobDescription.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner-sm" />
                  <span>Evaluating Job Fit...</span>
                </>
              ) : (
                <>
                  <Briefcase size={16} />
                  <span>Analyze Job Fit &amp; Gap Breakdown</span>
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="toast-banner error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Results Presentation */}
        {result && (
          <div className="job-matcher-results">
            {/* Overview Banner */}
            <div className="matcher-overview-card">
              <div className="overview-header">
                <TrendingUp size={22} className="text-ai-red" />
                <h3>Match Summary</h3>
              </div>
              <p className="overview-text">{result.match_overview}</p>
            </div>

            <div className="matcher-columns-grid">
              {/* Strongest Qualifications */}
              <div className="match-column strengths-col">
                <div className="column-header">
                  <CheckCircle2 size={18} className="text-success" />
                  <h4>Demonstrated Qualifications</h4>
                </div>
                <ul>
                  {result.strongest_qualifications?.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Transferable Skills */}
              <div className="match-column transferable-col">
                <div className="column-header">
                  <Lightbulb size={18} className="text-warning" />
                  <h4>Transferable Strengths</h4>
                </div>
                <ul>
                  {result.transferable_skills?.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              {/* Missing / Unclear Requirements */}
              <div className="match-column gaps-col">
                <div className="column-header">
                  <XCircle size={18} className="text-danger" />
                  <h4>Missing or Unclear Requirements</h4>
                </div>
                <ul>
                  {result.missing_or_unclear_requirements?.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Actionable Recommendations */}
            {result.recommendations && result.recommendations.length > 0 && (
              <div className="recommendations-card">
                <div className="rec-card-header">
                  <div className="header-left">
                    <Sparkles size={18} className="text-ai-red" />
                    <h4>Actionable Tailoring Recommendations</h4>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCopyRecommendations}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy Recommendations'}</span>
                  </button>
                </div>
                <ol className="recommendations-list">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ol>
              </div>
            )}

            <div className="disclaimer-note">
              <p>{result.disclaimer}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
