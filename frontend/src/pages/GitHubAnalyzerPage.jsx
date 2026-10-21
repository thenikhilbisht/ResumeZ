import { useState, useEffect } from 'react';
import {
  GitBranch,
  Star,
  GitFork,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  Bot,
  RefreshCw,
  Clock,
  Layers,
  Award,
  Code2,
  FolderGit2,
  Search,
  HelpCircle,
  X,
  Check,
  Copy,
} from 'lucide-react';
import { api } from '../services/api';

const POPULAR_DEMO_PROFILES = [
  { username: 'torvalds', label: 'Linus Torvalds (Linux / C)' },
  { username: 'gaearon', label: 'Dan Abramov (React / JS)' },
  { username: 'tiangolo', label: 'Sebastián Ramírez (FastAPI / Python)' },
  { username: 'shadcn', label: 'shadcn (UI / Next.js)' },
];

const TARGET_ROLES = [
  'Full Stack Engineer',
  'Backend Engineer',
  'Frontend Engineer',
  'DevOps / Cloud Engineer',
  'Data / ML Engineer',
  'Mobile Developer',
];

export default function GitHubAnalyzerPage() {
  const [usernameInput, setUsernameInput] = useState('');
  const [targetRole, setTargetRole] = useState('Full Stack Engineer');
  const [customRole, setCustomRole] = useState('');

  // Rate limit info
  const [rateLimitInfo, setRateLimitInfo] = useState(null);

  // Analysis states
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState('top_repos'); // 'top_repos' | 'all_repos' | 'languages' | 'gaps'

  // Rubric modal & snippet modal
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  const [activeSnippetRepo, setActiveSnippetRepo] = useState(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Fetch initial rate limit status on mount
  useEffect(() => {
    let ignore = false;
    api.github
      .rateLimitStatus()
      .then((data) => {
        if (!ignore) setRateLimitInfo(data);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  const effectiveRole = customRole.trim() || targetRole;

  // Execute Analysis
  const handleAnalyze = async (overrideUsername) => {
    const rawUser = overrideUsername || usernameInput;
    if (!rawUser.trim() || analyzing) return;

    try {
      setAnalyzing(true);
      setErrorMessage('');
      setAnalysisResult(null);

      const result = await api.github.analyze({
        username_or_url: rawUser.trim(),
        target_role: effectiveRole || undefined,
      });

      setAnalysisResult(result);

      // Refresh rate limit counter
      api.github
        .rateLimitStatus()
        .then((rl) => setRateLimitInfo(rl))
        .catch(() => {});
    } catch (err) {
      setErrorMessage(
        err.message || 'Failed to analyze GitHub profile. Please verify the username or profile URL.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  // Copy Markdown Summary
  const handleCopySummary = () => {
    if (!analysisResult) return;
    const text = `# ResumeZ GitHub Analysis: ${analysisResult.profile.name || analysisResult.profile.username} (@${analysisResult.profile.username})
- Score: ${analysisResult.heuristic_score.total_score}/100 (${analysisResult.heuristic_score.grade} - ${analysisResult.heuristic_score.rating_label})
- Public Repos: ${analysisResult.profile.public_repos} | Followers: ${analysisResult.profile.followers}
- Top Languages: ${analysisResult.language_distribution.map((l) => `${l.language} (${l.percentage}%)`).join(', ')}
- Recommendations:
${analysisResult.recommendations.map((r, i) => `  ${i + 1}. ${r}`).join('\n')}

*Disclaimer: Raw metrics from official GitHub API. Public activity alone does not establish coding ability.*`;

    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div className="github-analyzer-page">
      {/* Page Header */}
      <header className="page-header github-header">
        <div className="header-badge-row">
          <span className="badge badge-primary">GitHub Profile Analyzer</span>
          {rateLimitInfo && (
            <span
              className={`badge ${rateLimitInfo.remaining < 10 ? 'badge-warning' : 'badge-ghost'}`}
              title={`Resets at ${rateLimitInfo.reset_time_utc}`}
            >
              <Clock size={12} />
              <span>
                GitHub API Quota: {rateLimitInfo.remaining} / {rateLimitInfo.limit} remaining
              </span>
            </span>
          )}
        </div>
        <h1 className="page-title">
          <GitBranch size={28} className="text-ai-purple" />
          <span>GitHub Profile &amp; Portfolio Analyzer</span>
        </h1>
        <p className="page-description">
          Inspect public repositories, language distribution, README completeness, and testing rigour
          via GitHub&apos;s official REST API.
        </p>
      </header>

      {/* Official API & Grounding Disclosure Banner */}
      <div className="ai-disclosure-banner gh-disclosure">
        <ShieldCheck size={18} />
        <div>
          <strong>Official GitHub REST API Integration &amp; Grounding Guarantee:</strong>
          <p className="gh-disc-text">
            We fetch real, available public profile and repository data directly from GitHub. We never ask for passwords or bypass permissions.
            Public GitHub activity alone does not establish coding ability, as many experienced engineers contribute primarily to private or enterprise systems.
          </p>
        </div>
      </div>

      {/* Search & Configuration Card */}
      <div className="gh-search-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAnalyze();
          }}
          className="gh-search-form"
        >
          <div className="gh-input-group">
            <div className="gh-input-wrapper">
              <Search size={18} className="gh-search-icon" />
              <input
                type="text"
                className="gh-username-input"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Enter GitHub username or profile URL (e.g. torvalds or github.com/username)"
                disabled={analyzing}
                autoFocus
              />
              {usernameInput && (
                <button
                  type="button"
                  className="gh-clear-btn"
                  onClick={() => setUsernameInput('')}
                  title="Clear input"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="gh-role-wrapper">
              <select
                className="gh-role-select"
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value);
                  setCustomRole('');
                }}
                disabled={analyzing}
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="custom">Custom Role...</option>
              </select>

              {targetRole === 'custom' && (
                <input
                  type="text"
                  className="gh-custom-role-input"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="e.g. Staff Systems Architect"
                  disabled={analyzing}
                />
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary gh-analyze-btn"
              disabled={analyzing || !usernameInput.trim()}
            >
              {analyzing ? (
                <>
                  <RefreshCw size={16} className="spin-icon" />
                  <span>Analyzing GitHub API...</span>
                </>
              ) : (
                <>
                  <GitBranch size={16} />
                  <span>Analyze Profile</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Quick Demo Profiles */}
        <div className="gh-demo-profiles-row">
          <span className="demo-label">Try with popular public developers:</span>
          <div className="demo-chips">
            {POPULAR_DEMO_PROFILES.map((dp) => (
              <button
                key={dp.username}
                type="button"
                className="demo-chip-btn"
                onClick={() => {
                  setUsernameInput(dp.username);
                  handleAnalyze(dp.username);
                }}
                disabled={analyzing}
              >
                <GitBranch size={12} />
                <span>{dp.username}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error Message Alert */}
      {errorMessage && (
        <div className="alert alert-danger gh-error-alert">
          <AlertCircle size={20} />
          <div className="alert-content">
            <strong>Analysis Failed</strong>
            <p>{errorMessage}</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleAnalyze()}
          >
            Retry
          </button>
        </div>
      )}

      {/* Analysis Results View */}
      {analysisResult && (
        <div className="gh-results-container">
          {/* Top Bar Actions */}
          <div className="gh-results-top-bar">
            <div className="gh-analyzed-meta">
              <span className="meta-timestamp">
                <Clock size={13} />
                <span>Analyzed {analysisResult.analyzed_at}</span>
              </span>
              {analysisResult.cached && (
                <span className="badge badge-neutral" title="Served from in-memory cache to save GitHub rate limit">
                  Cached
                </span>
              )}
            </div>

            <div className="gh-action-buttons">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRubricModalOpen(true)}
              >
                <HelpCircle size={14} />
                <span>Scoring Rubric</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCopySummary}
              >
                {copiedSummary ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedSummary ? 'Copied Markdown' : 'Copy Summary'}</span>
              </button>
              <a
                href={analysisResult.profile.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                <ExternalLink size={14} />
                <span>View on GitHub</span>
              </a>
            </div>
          </div>

          {/* Profile Overview Hero & Score Card Grid */}
          <div className="gh-hero-grid">
            {/* Profile Info Card */}
            <div className="gh-profile-card">
              <div className="gh-avatar-row">
                <img
                  src={analysisResult.profile.avatar_url}
                  alt={analysisResult.profile.username}
                  className="gh-avatar"
                />
                <div className="gh-profile-names">
                  <h2 className="gh-name">{analysisResult.profile.name || analysisResult.profile.username}</h2>
                  <a
                    href={analysisResult.profile.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gh-username-link"
                  >
                    @{analysisResult.profile.username} <ExternalLink size={12} />
                  </a>
                  {analysisResult.target_role && (
                    <span className="gh-role-badge">
                      Target Role: <strong>{analysisResult.target_role}</strong>
                    </span>
                  )}
                </div>
              </div>

              {analysisResult.profile.bio && (
                <p className="gh-bio">&quot;{analysisResult.profile.bio}&quot;</p>
              )}

              <div className="gh-meta-chips">
                {analysisResult.profile.company && (
                  <span className="gh-meta-chip">🏢 {analysisResult.profile.company}</span>
                )}
                {analysisResult.profile.location && (
                  <span className="gh-meta-chip">📍 {analysisResult.profile.location}</span>
                )}
                {analysisResult.profile.blog && (
                  <a
                    href={analysisResult.profile.blog.startsWith('http') ? analysisResult.profile.blog : `https://${analysisResult.profile.blog}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gh-meta-chip link"
                  >
                    🔗 {analysisResult.profile.blog.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>

              <div className="gh-stat-boxes">
                <div className="gh-stat-box">
                  <span className="gh-stat-num">{analysisResult.profile.public_repos}</span>
                  <span className="gh-stat-label">Public Repos</span>
                </div>
                <div className="gh-stat-box">
                  <span className="gh-stat-num">{analysisResult.profile.followers}</span>
                  <span className="gh-stat-label">Followers</span>
                </div>
                <div className="gh-stat-box">
                  <span className="gh-stat-num">{analysisResult.profile.following}</span>
                  <span className="gh-stat-label">Following</span>
                </div>
                <div className="gh-stat-box">
                  <span className="gh-stat-num">{analysisResult.activity.recent_public_events_count}</span>
                  <span className="gh-stat-label">Recent Events</span>
                </div>
              </div>
            </div>

            {/* Heuristic Score Meter Card */}
            <div className="gh-score-card">
              <div className="gh-score-header">
                <span className="gh-score-title">Portfolio Health Score</span>
                <span className={`gh-grade-badge grade-${analysisResult.heuristic_score.grade.toLowerCase()}`}>
                  Grade {analysisResult.heuristic_score.grade}
                </span>
              </div>

              <div className="gh-score-gauge">
                <div className="gh-score-circle">
                  <span className="gh-score-number">{analysisResult.heuristic_score.total_score}</span>
                  <span className="gh-score-max">/ 100</span>
                </div>
                <div className="gh-score-rating">
                  <h3>{analysisResult.heuristic_score.rating_label}</h3>
                  <p className="gh-heuristic-note">
                    ResumeZ heuristic rubric evaluating public documentation, tests, licenses, and role alignment.
                  </p>
                </div>
              </div>

              {/* Category Mini-Bars */}
              <div className="gh-category-breakdown-list">
                <div className="gh-cat-row">
                  <div className="gh-cat-info">
                    <span>Documentation Quality</span>
                    <span>{analysisResult.heuristic_score.documentation_score} / 25</span>
                  </div>
                  <div className="gh-progress-bar">
                    <div
                      className="gh-progress-fill"
                      style={{ width: `${(analysisResult.heuristic_score.documentation_score / 25) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="gh-cat-row">
                  <div className="gh-cat-info">
                    <span>Code &amp; Language Breadth</span>
                    <span>{analysisResult.heuristic_score.code_breadth_score} / 25</span>
                  </div>
                  <div className="gh-progress-bar">
                    <div
                      className="gh-progress-fill"
                      style={{ width: `${(analysisResult.heuristic_score.code_breadth_score / 25) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="gh-cat-row">
                  <div className="gh-cat-info">
                    <span>Engineering &amp; Testing Rigour</span>
                    <span>{analysisResult.heuristic_score.testing_rigour_score} / 20</span>
                  </div>
                  <div className="gh-progress-bar">
                    <div
                      className="gh-progress-fill"
                      style={{ width: `${(analysisResult.heuristic_score.testing_rigour_score / 20) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="gh-cat-row">
                  <div className="gh-cat-info">
                    <span>Recent Activity &amp; Consistency</span>
                    <span>{analysisResult.heuristic_score.recent_activity_score} / 15</span>
                  </div>
                  <div className="gh-progress-bar">
                    <div
                      className="gh-progress-fill"
                      style={{ width: `${(analysisResult.heuristic_score.recent_activity_score / 15) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="gh-cat-row">
                  <div className="gh-cat-info">
                    <span>Role Alignment &amp; Presentation</span>
                    <span>{analysisResult.heuristic_score.role_alignment_score} / 15</span>
                  </div>
                  <div className="gh-progress-bar">
                    <div
                      className="gh-progress-fill"
                      style={{ width: `${(analysisResult.heuristic_score.role_alignment_score / 15) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Languages & Activity 2-Column Grid */}
          <div className="gh-grid-2col">
            {/* Language Distribution Card */}
            <div className="gh-card">
              <div className="gh-card-header">
                <Code2 size={18} className="text-ai-purple" />
                <h3>Primary Language Distribution</h3>
              </div>
              <p className="gh-card-sub">Calculated across all public repositories owned by @{analysisResult.profile.username}:</p>

              {analysisResult.language_distribution.length === 0 ? (
                <p className="text-muted">No primary languages detected in public repositories.</p>
              ) : (
                <div className="gh-lang-list">
                  {analysisResult.language_distribution.map((lang, idx) => (
                    <div key={idx} className="gh-lang-row">
                      <div className="gh-lang-info">
                        <span className="gh-lang-name">{lang.language}</span>
                        <span className="gh-lang-stats">
                          {lang.repo_count} {lang.repo_count === 1 ? 'repo' : 'repos'} ({lang.percentage}%)
                        </span>
                      </div>
                      <div className="gh-progress-bar">
                        <div
                          className="gh-progress-fill lang-fill"
                          style={{ width: `${lang.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Public Activity & Consistency Card */}
            <div className="gh-card">
              <div className="gh-card-header">
                <Clock size={18} className="text-ai-purple" />
                <h3>Public Activity &amp; Maintenance</h3>
              </div>
              <p className="gh-card-sub">Signals derived from recent public event streams:</p>

              <div className="gh-activity-content">
                <div className="gh-activity-status-row">
                  <span className="act-label">Recent Maintenance:</span>
                  <span className={`act-badge ${analysisResult.activity.has_recent_activity ? 'active' : 'inactive'}`}>
                    {analysisResult.activity.has_recent_activity ? (
                      <>
                        <CheckCircle2 size={14} /> Active within 90 days
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={14} /> Inactive on public GitHub
                      </>
                    )}
                  </span>
                </div>

                {analysisResult.activity.last_active_date && (
                  <div className="gh-activity-status-row">
                    <span className="act-label">Last Public Activity:</span>
                    <span className="act-value">
                      {new Date(analysisResult.activity.last_active_date).toLocaleDateString()}
                    </span>
                  </div>
                )}

                <div className="gh-activity-status-row">
                  <span className="act-label">Recent Public Events:</span>
                  <span className="act-value font-bold">
                    {analysisResult.activity.recent_public_events_count} events captured
                  </span>
                </div>

                {analysisResult.activity.active_event_types.length > 0 && (
                  <div className="gh-event-types-wrap">
                    <span className="sub-label">Captured Event Types:</span>
                    <div className="chip-group">
                      {analysisResult.activity.active_event_types.map((type, i) => (
                        <span key={i} className="chip chip-neutral">
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <p className="gh-activity-note">
                  Note: Developers who work primarily on private enterprise organizations will show minimal public event streams.
                </p>
              </div>
            </div>
          </div>

          {/* Top Repositories Showcase Section */}
          <div className="gh-card gh-repos-section">
            <div className="gh-card-header-between">
              <div className="header-left">
                <FolderGit2 size={18} className="text-ai-purple" />
                <h3>Featured Repositories ({analysisResult.top_repositories.length})</h3>
              </div>
              <div className="tab-pill-group">
                <button
                  type="button"
                  className={`tab-pill ${activeTab === 'top_repos' ? 'active' : ''}`}
                  onClick={() => setActiveTab('top_repos')}
                >
                  Top Original Projects
                </button>
                <button
                  type="button"
                  className={`tab-pill ${activeTab === 'all_repos' ? 'active' : ''}`}
                  onClick={() => setActiveTab('all_repos')}
                >
                  All Repositories ({analysisResult.repositories.length})
                </button>
              </div>
            </div>

            {/* Repositories Grid */}
            <div className="gh-repos-grid">
              {(activeTab === 'top_repos' ? analysisResult.top_repositories : analysisResult.repositories).map(
                (repo) => (
                  <div key={repo.id} className="gh-repo-card">
                    <div className="repo-card-top">
                      <div className="repo-name-group">
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="repo-title"
                        >
                          {repo.name} <ExternalLink size={13} />
                        </a>
                        {repo.is_fork && <span className="fork-pill">Fork</span>}
                      </div>

                      <div className="repo-meta-counts">
                        <span className="meta-item" title={`${repo.stargazers_count} stars`}>
                          <Star size={13} /> {repo.stargazers_count}
                        </span>
                        <span className="meta-item" title={`${repo.forks_count} forks`}>
                          <GitFork size={13} /> {repo.forks_count}
                        </span>
                      </div>
                    </div>

                    <p className={`repo-desc ${!repo.description ? 'missing-desc' : ''}`}>
                      {repo.description || '⚠️ No description provided for this repository.'}
                    </p>

                    {/* Quality Signals Badges */}
                    <div className="repo-signals-row">
                      <span className={`signal-badge ${repo.has_readme ? 'pass' : 'fail'}`}>
                        {repo.has_readme ? <Check size={12} /> : <X size={12} />} README
                      </span>
                      <span className={`signal-badge ${repo.has_tests ? 'pass' : 'neutral'}`}>
                        {repo.has_tests ? <Check size={12} /> : <AlertCircle size={12} />} Tests
                      </span>
                      <span className={`signal-badge ${repo.has_ci ? 'pass' : 'neutral'}`}>
                        {repo.has_ci ? <Check size={12} /> : <AlertCircle size={12} />} CI/CD
                      </span>
                      <span className={`signal-badge ${repo.has_license ? 'pass' : 'fail'}`}>
                        {repo.has_license ? repo.license_name || 'License' : 'No License'}
                      </span>
                      {repo.language && <span className="lang-tag">{repo.language}</span>}
                    </div>

                    {/* Topics */}
                    {repo.topics?.length > 0 && (
                      <div className="repo-topics-wrap">
                        {repo.topics.slice(0, 5).map((topic, i) => (
                          <span key={i} className="topic-chip">
                            #{topic}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* README snippet button if present */}
                    {repo.readme_snippet && (
                      <button
                        type="button"
                        className="btn-snippet-toggle"
                        onClick={() => setActiveSnippetRepo(activeSnippetRepo?.id === repo.id ? null : repo)}
                      >
                        <BookOpen size={13} />
                        <span>{activeSnippetRepo?.id === repo.id ? 'Hide README' : 'Preview README'}</span>
                      </button>
                    )}

                    {/* Expanded README snippet drawer */}
                    {activeSnippetRepo?.id === repo.id && (
                      <div className="readme-snippet-drawer">
                        <div className="snippet-header">
                          <span>README Preview: {repo.name}</span>
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => setActiveSnippetRepo(null)}
                          >
                            ×
                          </button>
                        </div>
                        <pre className="snippet-pre">{repo.readme_snippet}...</pre>
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          </div>

          {/* Gaps & Actionable Recommendations */}
          <div className="gh-grid-2col">
            {/* Identified Portfolio Gaps */}
            <div className="gh-card">
              <div className="gh-card-header">
                <AlertTriangle size={18} className="text-warning" />
                <h3>Identified Portfolio Gaps</h3>
              </div>
              <p className="gh-card-sub">Specific areas where public evidence is currently lacking:</p>

              <div className="gh-gaps-list">
                {analysisResult.portfolio_gaps.missing_descriptions?.length > 0 && (
                  <div className="gap-item">
                    <span className="gap-title text-warning">Missing Repository Descriptions:</span>
                    <div className="chip-group">
                      {analysisResult.portfolio_gaps.missing_descriptions.map((name, i) => (
                        <span key={i} className="chip chip-warning">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysisResult.portfolio_gaps.missing_readmes?.length > 0 && (
                  <div className="gap-item">
                    <span className="gap-title text-danger">Repositories Without README:</span>
                    <div className="chip-group">
                      {analysisResult.portfolio_gaps.missing_readmes.map((name, i) => (
                        <span key={i} className="chip chip-danger">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysisResult.portfolio_gaps.missing_tests_or_ci?.length > 0 && (
                  <div className="gap-item">
                    <span className="gap-title text-warning">No Test Suite or CI Signals Detected:</span>
                    <div className="chip-group">
                      {analysisResult.portfolio_gaps.missing_tests_or_ci.map((name, i) => (
                        <span key={i} className="chip chip-neutral">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysisResult.portfolio_gaps.missing_licenses?.length > 0 && (
                  <div className="gap-item">
                    <span className="gap-title text-muted">Missing Open Source License:</span>
                    <div className="chip-group">
                      {analysisResult.portfolio_gaps.missing_licenses.map((name, i) => (
                        <span key={i} className="chip chip-neutral">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysisResult.portfolio_gaps.missing_descriptions?.length === 0 &&
                  analysisResult.portfolio_gaps.missing_readmes?.length === 0 &&
                  analysisResult.portfolio_gaps.missing_tests_or_ci?.length === 0 && (
                    <div className="no-gaps-card">
                      <CheckCircle2 size={24} className="text-success" />
                      <div>
                        <strong>Excellent Documentation Coverage</strong>
                        <p>All featured repositories have descriptions, READMEs, and engineering signals attached.</p>
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {/* Specific Recommendations */}
            <div className="gh-card">
              <div className="gh-card-header">
                <Award size={18} className="text-ai-purple" />
                <h3>Prioritized Portfolio Recommendations</h3>
              </div>
              <p className="gh-card-sub">Concrete steps to make this public GitHub presence stand out to technical recruiters:</p>

              <div className="gh-recommendations-list">
                {analysisResult.recommendations?.map((rec, idx) => (
                  <div key={idx} className="recommendation-row">
                    <span className="rec-num">{idx + 1}</span>
                    <span className="rec-text">{rec}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Optional Google Gemini AI Portfolio Insights */}
          <div className="gh-card ai-insights-card">
            <div className="gh-card-header ai-gradient-title">
              <Sparkles size={18} className="text-ai-purple" />
              <h3>AI Portfolio Positioning</h3>
              <span className="badge-ai-model">ResumeZ AI</span>
            </div>

            {analysisResult.ai_insights ? (
              <div className="ai-insights-body">
                <p className="ai-summary-highlight">
                  {analysisResult.ai_insights.summary_assessment}
                </p>

                <div className="ai-insights-grid">
                  <div className="ai-insight-box">
                    <h4>
                      <CheckCircle2 size={16} className="text-success" /> Key Strengths for {analysisResult.target_role || 'Target Role'}
                    </h4>
                    <ul>
                      {analysisResult.ai_insights.strengths_for_role?.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="ai-insight-box">
                    <h4>
                      <Award size={16} className="text-ai-purple" /> Recruiter Optimization Tips
                    </h4>
                    <ul>
                      {analysisResult.ai_insights.high_impact_recommendations?.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  {analysisResult.ai_insights.project_ideas_to_fill_gaps?.length > 0 && (
                    <div className="ai-insight-box full-width">
                      <h4>
                        <Layers size={16} /> Recommended Project Ideas to Fill Role Gaps
                      </h4>
                      <ul>
                        {analysisResult.ai_insights.project_ideas_to_fill_gaps.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="ai-unavailable-card">
                <div className="ai-unavail-icon">
                  <Bot size={28} />
                </div>
                <div className="ai-unavail-body">
                  <h4>AI Positioning Unconfigured</h4>
                  <p>
                    Deep semantic portfolio critique and role alignment recommendations require a <code>GEMINI_API_KEY</code> configured in backend environment.
                  </p>
                  <p className="ai-unavail-note">
                    Note: All raw GitHub metrics, language charts, repository audits, and the deterministic 0-100 heuristic health score above are 100% active and uncompromised.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rubric Explanation Modal */}
      {rubricModalOpen && (
        <div className="modal-backdrop" onClick={() => setRubricModalOpen(false)}>
          <div className="modal-card rubric-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">GitHub Portfolio Health Rubric</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setRubricModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="rubric-modal-body">
              <p>
                ResumeZ calculates a transparent 0-100 baseline score assessing the public presentation, documentation, and technical depth of a GitHub developer profile:
              </p>

              <div className="rubric-expl-item">
                <h4>1. Documentation Quality (25 pts)</h4>
                <p>
                  Evaluates repository descriptions (10 pts), presence of comprehensive README files on top projects (10 pts), and actionable quickstart/installation guides (5 pts).
                </p>
              </div>

              <div className="rubric-expl-item">
                <h4>2. Code &amp; Language Breadth (25 pts)</h4>
                <p>
                  Rewards language diversity and explicit stack detection (15 pts) along with authored, original non-fork repositories (10 pts).
                </p>
              </div>

              <div className="rubric-expl-item">
                <h4>3. Engineering &amp; Testing Rigour (20 pts)</h4>
                <p>
                  Identifies automated test suites (pytest, jest, vitest) (8 pts), CI/CD workflow automation (6 pts), and standard open source licenses (6 pts).
                </p>
              </div>

              <div className="rubric-expl-item">
                <h4>4. Recent Activity &amp; Consistency (15 pts)</h4>
                <p>
                  Rewards active public event streams in the past 90 days (10 pts) and established profile longevity (5 pts).
                </p>
              </div>

              <div className="rubric-expl-item">
                <h4>5. Target Role Alignment &amp; Presentation (15 pts)</h4>
                <p>
                  Measures technology overlap against the target role (12 pts) plus complete profile bio and contact links (3 pts).
                </p>
              </div>

              <div className="ai-disclosure-banner mt-3">
                <ShieldCheck size={16} />
                <span>
                  <strong>Important Notice:</strong> This score is a heuristic presentation metric. It does not replace code reviews or establish candidate ability in private/enterprise environments.
                </span>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRubricModalOpen(false)}
              >
                Close Rubric
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
