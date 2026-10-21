import { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Check,
  Copy,
  AlertCircle,
  ShieldCheck,
  Bot,
  RefreshCw,
  HelpCircle,
  CheckCircle2,
  TrendingUp,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../services/api';

const TONES = [
  { id: 'impact', label: 'Impact-Driven', desc: 'Emphasizes business results and action verbs' },
  { id: 'concise', label: 'Concise & Punchy', desc: 'Cuts fluff and maximizes word efficiency' },
  { id: 'leadership', label: 'Executive & Strategic', desc: 'Highlights ownership, vision, and team impact' },
  { id: 'technical', label: 'Technical Depth', desc: 'Focuses on architecture, tools, and technical rigour' },
];

export default function AiCopilotModal({ isOpen, ...props }) {
  if (!isOpen) return null;
  return <AiCopilotDialog {...props} />;
}

function AiCopilotDialog({
  onClose,
  aiStatus,
  initialMode = 'rewrite',
  initialSectionType = 'summary',
  initialText = '',
  targetRole = '',
  targetLabel = '',
  onApply,
}) {
  const [mode, setMode] = useState(initialMode);
  const [sectionType, setSectionType] = useState(initialSectionType);
  const [text, setText] = useState(initialText);
  const [supportingFacts, setSupportingFacts] = useState('');
  const [tone, setTone] = useState('impact');
  const [targetRoleInput, setTargetRoleInput] = useState(targetRole);

  const [loading, setLoading] = useState(false);
  const [generationState, setGenerationState] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [error, setError] = useState('');
  const [rewriteResult, setRewriteResult] = useState(null);
  const [quantifyResult, setQuantifyResult] = useState(null);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const factsInputRef = useRef(null);
  const resultsRef = useRef(null);

  // Handle ESC and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [loading, onClose]);

  // Execute Grounded Rewrite with real Gemini API
  const handleExecuteRewrite = async () => {
    if (!text.trim() || loading) return;
    try {
      setLoading(true);
      setGenerationState('loading');
      setError('');
      setRewriteResult(null);

      const res = await api.ai.rewrite({
        section_type: sectionType,
        original_text: text.trim(),
        target_role: targetRoleInput.trim() || undefined,
        supporting_facts: supportingFacts.trim() || undefined,
        tone,
      });

      setRewriteResult(res);
      setGenerationState('success');

      // Smooth scroll to suggestions
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch (err) {
      setError(err.message || 'ResumeZ AI rewrite request failed.');
      setGenerationState('error');
    } finally {
      setLoading(false);
    }
  };

  // Execute Measurable Bullet Quantification with real Gemini API
  const handleExecuteQuantify = async () => {
    if (!text.trim() || loading) return;
    try {
      setLoading(true);
      setGenerationState('loading');
      setError('');
      setQuantifyResult(null);

      const res = await api.ai.quantifyBullet({
        bullet_text: text.trim(),
        supporting_facts: supportingFacts.trim() || undefined,
        target_role: targetRoleInput.trim() || undefined,
      });

      setQuantifyResult(res);
      setGenerationState('success');

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch (err) {
      setError(err.message || 'ResumeZ AI metric quantification failed.');
      setGenerationState('error');
    } finally {
      setLoading(false);
    }
  };

  // Copy helper
  const handleCopy = (content, index) => {
    navigator.clipboard.writeText(content);
    setCopiedIdx(index);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  // Apply to resume callback
  const handleApply = (content) => {
    if (onApply) {
      onApply(content);
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card ai-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-copilot-title"
      >
        {/* Stable Header (Fixed, Never Scrolls) */}
        <div className="ai-modal-header-fixed">
          <div className="ai-modal-header">
            <div className="ai-modal-title-group">
              <div className="ai-modal-icon-badge">
                <Sparkles size={18} className="text-ai-purple" />
              </div>
              <div>
                <h3 id="ai-copilot-title" className="ai-modal-title">
                  ResumeZ AI Copilot
                </h3>
                <p className="ai-modal-subtitle">
                  {targetLabel ? `Optimizing: ${targetLabel}` : 'Grounded Resume AI Assistant'}
                </p>
              </div>
              <span className="badge-ai-model">
                {aiStatus?.model || 'Gemini 2.5'}
              </span>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              disabled={loading}
              aria-label="Close AI Copilot"
            >
              <X size={18} />
            </button>
          </div>

          {/* Privacy & In-Memory Disclosure */}
          <div className="ai-disclosure-banner">
            <ShieldCheck size={15} className="flex-shrink-0" />
            <span>
              <strong>Grounded Privacy Guarantee:</strong> Text is processed in-memory via official AI SDK solely for this request. We never store prompts or invent unverifiable qualifications.
            </span>
          </div>

          {/* Visible Generation Status Banner */}
          {generationState === 'loading' && (
            <div className="ai-status-strip loading" role="status" aria-live="polite">
              <RefreshCw size={15} className="spin-icon text-primary" />
              <span className="font-semibold text-sm">Generating rewrite with Gemini AI… Please wait</span>
            </div>
          )}

          {generationState === 'success' && (
            <div className="ai-status-strip success" role="status" aria-live="polite">
              <CheckCircle2 size={16} className="text-success" />
              <span className="font-semibold text-sm">Rewrite generated! Review suggestions below, copy, or apply directly to your resume.</span>
            </div>
          )}

          {generationState === 'error' && (
            <div className="ai-status-strip error" role="alert">
              <div className="flex-align-center gap-2 flex-1">
                <AlertCircle size={16} className="text-danger flex-shrink-0" />
                <span className="text-sm">{error || 'Generation failed. Please try again.'}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm flex-align-center gap-1"
                onClick={mode === 'rewrite' ? handleExecuteRewrite : handleExecuteQuantify}
                disabled={loading}
              >
                <RotateCcw size={13} />
                <span>Retry</span>
              </button>
            </div>
          )}
        </div>

        {/* AI Unavailable Notice */}
        {!aiStatus?.available ? (
          <div className="ai-unavailable-card mt-3">
            <div className="ai-unavail-icon">
              <Bot size={28} />
            </div>
            <div className="ai-unavail-body">
              <h4>ResumeZ AI Is Currently Unconfigured</h4>
              <p>
                To enable AI rewrites and metric quantification, provide a valid{' '}
                <code>GEMINI_API_KEY</code> in your backend <code>.env</code> file and restart the API server.
              </p>
              <p className="ai-unavail-note">
                Manual editing, live previews, and deterministic scoring remain fully functional without AI.
              </p>
            </div>
          </div>
        ) : (
          /* Single Primary Scrollable Content Region (No nested scrollbars) */
          <div className="ai-modal-content-scroll">
            {/* Mode Tabs */}
            <div className="ai-modal-tabs">
              <button
                type="button"
                className={`ai-tab-btn ${mode === 'rewrite' ? 'active' : ''}`}
                onClick={() => {
                  setMode('rewrite');
                  setError('');
                  setGenerationState('idle');
                }}
              >
                <Sparkles size={15} />
                <span>Grounded Section Rewrite</span>
              </button>
              <button
                type="button"
                className={`ai-tab-btn ${mode === 'quantify' ? 'active' : ''}`}
                onClick={() => {
                  setMode('quantify');
                  setError('');
                  setGenerationState('idle');
                }}
              >
                <TrendingUp size={15} />
                <span>Achievement Metric Assistant</span>
              </button>
            </div>

            {/* MODE 1: GROUNDED REWRITE */}
            {mode === 'rewrite' && (
              <div className="ai-form-layout">
                {/* Section Type & Tone selectors */}
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="ai-section-type">Section Context</label>
                    <select
                      id="ai-section-type"
                      className="form-control"
                      value={sectionType}
                      onChange={(e) => setSectionType(e.target.value)}
                    >
                      <option value="summary">Professional Summary</option>
                      <option value="experience_bullet">Work Experience Bullet</option>
                      <option value="project_description">Key Project Description</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="ai-target-role">Target Role (Optional context)</label>
                    <input
                      id="ai-target-role"
                      type="text"
                      className="form-control"
                      value={targetRoleInput}
                      onChange={(e) => setTargetRoleInput(e.target.value)}
                      placeholder="e.g. Staff Backend Engineer"
                    />
                  </div>
                </div>

                {/* Tone Pill Selector */}
                <div className="form-group">
                  <label>Rewrite Tone</label>
                  <div className="ai-tone-grid">
                    {TONES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`ai-tone-btn ${tone === t.id ? 'active' : ''}`}
                        onClick={() => setTone(t.id)}
                        title={t.desc}
                      >
                        <span className="ai-tone-name">{t.label}</span>
                        <span className="ai-tone-desc">{t.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text to Rewrite */}
                <div className="form-group">
                  <label htmlFor="ai-original-text">Original Text to Improve *</label>
                  <textarea
                    id="ai-original-text"
                    className="form-control"
                    rows={4}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter or paste the text you want AI Copilot to rewrite..."
                  />
                  <div className="field-hint">
                    Provide your draft. AI Copilot will enhance clarity, grammar, and ATS impact.
                  </div>
                </div>

                {/* Optional Supporting Facts */}
                <div className="form-group">
                  <label htmlFor="ai-facts-input">Supporting Facts / Context (Optional)</label>
                  <input
                    id="ai-facts-input"
                    type="text"
                    className="form-control"
                    value={supportingFacts}
                    onChange={(e) => setSupportingFacts(e.target.value)}
                    placeholder="e.g. Used PostgreSQL and Redis, scaled to 20k RPS, saved $40k/yr"
                  />
                  <div className="field-hint">
                    Adding real facts ensures the rewrite remains 100% grounded and verifiable.
                  </div>
                </div>

                {/* Submit Action Button */}
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-lg"
                  onClick={handleExecuteRewrite}
                  disabled={loading || !text.trim()}
                  aria-busy={loading}
                >
                  {loading ? (
                    <span className="btn-loading-content">
                      <RefreshCw size={16} className="spin-icon" />
                      <span>Generating rewrite…</span>
                    </span>
                  ) : generationState === 'success' ? (
                    <span className="flex-align-center gap-2">
                      <RefreshCw size={16} />
                      <span>Regenerate AI Rewrite</span>
                    </span>
                  ) : (
                    <span className="flex-align-center gap-2">
                      <Sparkles size={16} />
                      <span>Generate AI Rewrite</span>
                    </span>
                  )}
                </button>

                {/* Results Section */}
                {rewriteResult && (
                  <div ref={resultsRef} className="ai-results-wrapper">
                    <div className="ai-result-section-title">
                      <CheckCircle2 size={18} className="text-success" />
                      <span>AI Rewritten Suggestions ({rewriteResult.improved_versions?.length || 0})</span>
                    </div>

                    <div className="ai-versions-list">
                      {rewriteResult.improved_versions?.map((version, idx) => (
                        <div key={idx} className="ai-version-card">
                          <div className="ai-version-header">
                            <span className="ai-version-tag">Version #{idx + 1}</span>
                            <div className="ai-version-actions">
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleCopy(version, idx)}
                                title="Copy to clipboard"
                              >
                                {copiedIdx === idx ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                                <span>{copiedIdx === idx ? 'Copied' : 'Copy'}</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleApply(version)}
                                title="Apply this rewritten text to your resume"
                              >
                                <Check size={14} />
                                <span>Apply to Resume</span>
                              </button>
                            </div>
                          </div>
                          <div className="ai-version-body">
                            <p>{version}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {rewriteResult.explanation && (
                      <div className="ai-explanation-box">
                        <strong>Rationale:</strong> {rewriteResult.explanation}
                      </div>
                    )}

                    {rewriteResult.missing_facts_needed?.length > 0 && (
                      <div className="ai-questions-box mt-2">
                        <div className="ai-q-header">
                          <HelpCircle size={16} />
                          <span>Suggestions for Stronger Impact (Missing Facts):</span>
                        </div>
                        <ul className="ai-q-list">
                          {rewriteResult.missing_facts_needed.map((fact, i) => (
                            <li key={i}>{fact}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: ACHIEVEMENT METRIC ASSISTANT */}
            {mode === 'quantify' && (
              <div className="ai-form-layout">
                {/* Target Role */}
                <div className="form-group">
                  <label htmlFor="ai-quant-role">Target Role (Optional context)</label>
                  <input
                    id="ai-quant-role"
                    type="text"
                    className="form-control"
                    value={targetRoleInput}
                    onChange={(e) => setTargetRoleInput(e.target.value)}
                    placeholder="e.g. Senior Software Engineer"
                  />
                </div>

                {/* Bullet Text */}
                <div className="form-group">
                  <label htmlFor="ai-quant-bullet">Accomplishment Bullet to Quantify *</label>
                  <textarea
                    id="ai-quant-bullet"
                    className="form-control"
                    rows={3}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="e.g. Optimized database query performance and improved application loading times."
                  />
                </div>

                {/* Supporting Facts Input */}
                <div className="form-group">
                  <label htmlFor="ai-quant-facts">Supporting Facts &amp; Metrics</label>
                  <textarea
                    id="ai-quant-facts"
                    ref={factsInputRef}
                    className="form-control"
                    rows={3}
                    value={supportingFacts}
                    onChange={(e) => setSupportingFacts(e.target.value)}
                    placeholder="e.g. Cut p99 latency from 1.5s to 200ms using Redis caching; handled 4M requests/day; reduced AWS DB costs by 30%."
                  />
                  <div className="field-hint text-warning">
                    <strong>Grounded Anti-Hallucination Guardrail:</strong> ResumeZ AI will ONLY generate quantified metrics if you provide real numbers or facts here. Without facts, it will formulate targeted questions to help you calculate them.
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-lg"
                  onClick={handleExecuteQuantify}
                  disabled={loading || !text.trim()}
                  aria-busy={loading}
                >
                  {loading ? (
                    <span className="btn-loading-content">
                      <RefreshCw size={16} className="spin-icon" />
                      <span>Analyzing facts…</span>
                    </span>
                  ) : generationState === 'success' ? (
                    <span className="flex-align-center gap-2">
                      <RefreshCw size={16} />
                      <span>Re-analyze Bullet</span>
                    </span>
                  ) : (
                    <span className="flex-align-center gap-2">
                      <TrendingUp size={16} />
                      <span>Analyze &amp; Quantify Bullet</span>
                    </span>
                  )}
                </button>

                {/* Results Section */}
                {quantifyResult && (
                  <div ref={resultsRef} className="ai-results-wrapper">
                    {/* Case A: Facts were sufficient and bullet was quantified */}
                    {quantifyResult.has_sufficient_facts && quantifyResult.quantified_bullet ? (
                      <div className="ai-version-card highlighted">
                        <div className="ai-version-header">
                          <span className="ai-version-tag success">
                            <CheckCircle2 size={13} /> Grounded Measurable Bullet
                          </span>
                          <div className="ai-version-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleCopy(quantifyResult.quantified_bullet, 'quant')}
                            >
                              {copiedIdx === 'quant' ? <Check size={14} className="text-success" /> : <Copy size={14} />}
                              <span>{copiedIdx === 'quant' ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleApply(quantifyResult.quantified_bullet)}
                            >
                              <Check size={14} />
                              <span>Apply to Resume</span>
                            </button>
                          </div>
                        </div>
                        <div className="ai-version-body">
                          <p className="quantified-text">{quantifyResult.quantified_bullet}</p>
                          {quantifyResult.explanation && (
                            <p className="quantified-expl">{quantifyResult.explanation}</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Case B: Facts were missing - Show Clarifying Questions to prevent hallucination */
                      <div className="ai-questions-box">
                        <div className="ai-q-header">
                          <HelpCircle size={18} className="text-warning flex-shrink-0" />
                          <div>
                            <strong>Missing Measurable Facts (Anti-Hallucination Guardrail)</strong>
                            <p className="ai-q-sub">
                              ResumeZ AI refused to invent fake numbers. To formulate a truthful, metrics-backed bullet, answer these clarifying questions:
                            </p>
                          </div>
                        </div>

                        <ol className="ai-q-numbered-list">
                          {quantifyResult.questions_to_quantify?.map((q, idx) => (
                            <li key={idx} className="ai-q-item">
                              <span className="ai-q-num">{idx + 1}</span>
                              <span className="ai-q-text">{q}</span>
                            </li>
                          ))}
                        </ol>

                        <div className="ai-q-action-tip">
                          <span>Tip: Enter your answers in the <strong>Supporting Facts &amp; Metrics</strong> field above and click <strong>Analyze &amp; Quantify</strong> again.</span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              factsInputRef.current?.focus();
                              factsInputRef.current?.scrollIntoView({ behavior: 'smooth' });
                            }}
                          >
                            Add Facts Above
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer (Fixed, Clean Close) */}
        <div className="modal-actions ai-modal-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={loading}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
