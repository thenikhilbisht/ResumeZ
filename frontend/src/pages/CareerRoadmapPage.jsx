import { useState } from 'react';
import { api } from '../services/api';
import {
  Compass,
  CheckCircle2,
  BookOpen,
  FolderGit2,
  Award,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';

export default function CareerRoadmapPage() {
  const [currentRole, setCurrentRole] = useState('Software Engineer');
  const [targetRole, setTargetRole] = useState('Senior Backend Architect');
  const [currentLevel, setCurrentLevel] = useState('mid');
  const [timelineMonths, setTimelineMonths] = useState(6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Restore saved roadmap & checked items from local storage if present
  const [roadmap, setRoadmap] = useState(() => {
    try {
      const savedRoadmap = localStorage.getItem('resumez_saved_roadmap');
      return savedRoadmap ? JSON.parse(savedRoadmap) : null;
    } catch {
      return null;
    }
  });
  const [completedItems, setCompletedItems] = useState(() => {
    try {
      const savedChecks = localStorage.getItem('resumez_roadmap_checks');
      return savedChecks ? JSON.parse(savedChecks) : {};
    } catch {
      return {};
    }
  });

  const handleGenerateRoadmap = async (e) => {
    e.preventDefault();
    if (!currentRole.trim() || !targetRole.trim()) return;

    setLoading(true);
    setError('');
    try {
      const res = await api.career.roadmap({
        current_role: currentRole.trim(),
        target_role: targetRole.trim(),
        current_level: currentLevel,
        target_timeline_months: Number(timelineMonths),
      });
      setRoadmap(res);
      setCompletedItems({});
      try {
        localStorage.setItem('resumez_saved_roadmap', JSON.stringify(res));
        localStorage.setItem('resumez_roadmap_checks', JSON.stringify({}));
      } catch {
        // Storage full
      }
    } catch (err) {
      setError(err.message || 'Failed to construct career roadmap. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCheck = (id) => {
    setCompletedItems((prev) => {
      const updated = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('resumez_roadmap_checks', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  // Calculate overall completion percentage
  const totalCheckpoints = roadmap?.milestones?.reduce(
    (acc, m) =>
      acc + (m.skills_to_acquire?.length || 0) + (m.key_deliverables?.length || 0),
    0
  ) || 0;

  const checkedCount = Object.values(completedItems).filter(Boolean).length;
  const progressPercent = totalCheckpoints > 0 ? Math.round((checkedCount / totalCheckpoints) * 100) : 0;

  return (
    <div className="career-roadmap-page">
      <div className="career-roadmap-container">
        {/* Header */}
        <div className="roadmap-header">
          <div className="tools-badge-chip">
            <Compass size={14} className="badge-sparkle-icon" />
            <span>Engineering Career Pathway</span>
          </div>
          <h1>Personalized Career Roadmap &amp; Skill Progression</h1>
          <p>
            Build milestone checkpoints from your current role toward target engineering stages.
            Track verified project deliverables, system design prerequisites, and technical mastery.
          </p>
        </div>

        {/* Configuration Form */}
        <form onSubmit={handleGenerateRoadmap} className="roadmap-form-card">
          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="current-role">Current Role</label>
              <input
                id="current-role"
                type="text"
                className="form-input"
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
                placeholder="e.g. Mid-Level Frontend Engineer"
                required
              />
            </div>

            <div className="form-group flex-1">
              <label htmlFor="target-role">Target Promotion / Destination Role</label>
              <input
                id="target-role"
                type="text"
                className="form-input"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full Stack Architect / Staff SRE"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="current-level">Current Career Level</label>
              <select
                id="current-level"
                className="form-select"
                value={currentLevel}
                onChange={(e) => setCurrentLevel(e.target.value)}
              >
                <option value="junior">Junior (0 - 2 years)</option>
                <option value="mid">Mid-Level (2 - 5 years)</option>
                <option value="senior">Senior (5 - 8 years)</option>
                <option value="lead">Staff / Lead (8+ years)</option>
              </select>
            </div>

            <div className="form-group flex-1">
              <label htmlFor="timeline-months">Target Timeline Horizon</label>
              <select
                id="timeline-months"
                className="form-select"
                value={timelineMonths}
                onChange={(e) => setTimelineMonths(Number(e.target.value))}
              >
                <option value="3">3 Months (Sprint)</option>
                <option value="6">6 Months (Standard Focus)</option>
                <option value="12">12 Months (Comprehensive Leap)</option>
                <option value="24">24 Months (Multi-Stage Transformation)</option>
              </select>
            </div>
          </div>

          <div className="form-actions-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !currentRole.trim() || !targetRole.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner-sm" />
                  <span>Synthesizing Engineering Milestones...</span>
                </>
              ) : (
                <>
                  <Compass size={16} />
                  <span>Generate Career Roadmap</span>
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

        {/* Roadmap Display */}
        {roadmap && (
          <div className="roadmap-results-section">
            {/* Strategy & Progress Strip */}
            <div className="strategy-banner-card">
              <div className="strategy-top">
                <div className="strategy-info">
                  <div className="target-pill">
                    <TrendingUp size={14} />
                    <span>Goal: {roadmap.target_role}</span>
                  </div>
                  <h3>Executive Strategy Overview</h3>
                  <p className="strategy-text">{roadmap.executive_strategy}</p>
                </div>

                {totalCheckpoints > 0 && (
                  <div className="progress-radial-box">
                    <div className="progress-number">{progressPercent}%</div>
                    <span className="progress-label">
                      {checkedCount} / {totalCheckpoints} Done
                    </span>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Milestones Timeline */}
            <div className="milestones-timeline">
              {roadmap.milestones?.map((m, idx) => (
                <div key={idx} className="timeline-node-card">
                  <div className="node-marker">
                    <span className="marker-dot" />
                    <span className="month-badge">Month {m.month}</span>
                  </div>

                  <div className="node-card-content">
                    <div className="node-card-header">
                      <h3>{m.phase_title}</h3>
                      <span className="focus-pill">{m.focus_area}</span>
                    </div>

                    <div className="node-grid">
                      {/* Skills to Acquire */}
                      <div className="node-subcol">
                        <div className="subcol-title">
                          <BookOpen size={16} className="text-ai-red" />
                          <span>Core Competencies to Master</span>
                        </div>
                        <ul className="checklist">
                          {m.skills_to_acquire?.map((skill, sIdx) => {
                            const checkId = `m${idx}-s${sIdx}`;
                            const isChecked = Boolean(completedItems[checkId]);
                            return (
                              <li
                                key={sIdx}
                                className={isChecked ? 'checked' : ''}
                                onClick={() => toggleCheck(checkId)}
                              >
                                <span className={`check-circle ${isChecked ? 'active' : ''}`}>
                                  {isChecked && <CheckCircle2 size={12} />}
                                </span>
                                <span className="item-text">{skill}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {/* Recommended Projects */}
                      <div className="node-subcol">
                        <div className="subcol-title">
                          <FolderGit2 size={16} className="text-warning" />
                          <span>Portfolio Project Milestone</span>
                        </div>
                        <ul className="project-list">
                          {m.recommended_projects?.map((proj, pIdx) => (
                            <li key={pIdx}>{proj}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Key Deliverables */}
                      <div className="node-subcol">
                        <div className="subcol-title">
                          <CheckCircle2 size={16} className="text-success" />
                          <span>Verification Deliverables</span>
                        </div>
                        <ul className="checklist">
                          {m.key_deliverables?.map((deliv, dIdx) => {
                            const checkId = `m${idx}-d${dIdx}`;
                            const isChecked = Boolean(completedItems[checkId]);
                            return (
                              <li
                                key={dIdx}
                                className={isChecked ? 'checked' : ''}
                                onClick={() => toggleCheck(checkId)}
                              >
                                <span className={`check-circle ${isChecked ? 'active' : ''}`}>
                                  {isChecked && <CheckCircle2 size={12} />}
                                </span>
                                <span className="item-text">{deliv}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Recommended Certifications */}
            {roadmap.recommended_certifications &&
              roadmap.recommended_certifications.length > 0 && (
                <div className="certifications-card">
                  <div className="cert-header">
                    <Award size={20} className="text-ai-red" />
                    <h4>Recommended Industry Credentials &amp; Certifications</h4>
                  </div>
                  <div className="cert-pills-row">
                    {roadmap.recommended_certifications.map((cert, cIdx) => (
                      <span key={cIdx} className="cert-pill">
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
