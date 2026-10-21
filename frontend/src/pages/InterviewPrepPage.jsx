import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Code2,
  Brain,
  Compass,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  Search,
  ArrowRight,
  ArrowLeft,
  Check,
  X,
  Bookmark,
  FileText,
  Layers,
  TrendingUp,
  AlertCircle,
  Save,
  Clock,
  ChevronRight,
  Target,
  RefreshCw,
  HelpCircle,
  BarChart2,
} from 'lucide-react';
import { api } from '../services/api';
import {
  ALL_INITIAL_QUESTIONS,
  APTITUDE_TOPICS,
  REASONING_TOPICS,
  DSA_TOPICS,
} from '../data/interviewQuestions';

const PAGE_SIZE = 10;

export default function InterviewPrepPage() {
  // Questions Bank
  const [questions, setQuestions] = useState(ALL_INITIAL_QUESTIONS);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Navigation & Category Views: 'all' | 'aptitude' | 'reasoning' | 'dsa' | 'progress' | 'ai_practice'
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeQuestionId, setActiveQuestionId] = useState(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [page, setPage] = useState(1);

  // Interactive Question Practice State
  const [selectedOption, setSelectedOption] = useState(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [questionNotes, setQuestionNotes] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // AI Mock Practice States
  const [practiceQuestion, setPracticeQuestion] = useState(
    'Tell me about a challenging distributed system or database bottleneck you diagnosed and resolved.'
  );
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceInterviewType, setPracticeInterviewType] = useState('technical');
  const [evaluatingPractice, setEvaluatingPractice] = useState(false);
  const [practiceFeedback, setPracticeFeedback] = useState(null);
  const [practiceError, setPracticeError] = useState('');

  // Resume Questions State
  const [userResumes, setUserResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [generatingResumeQuestions, setGeneratingResumeQuestions] = useState(false);
  const [resumeQuestionsResult, setResumeQuestionsResult] = useState(null);
  const [resumeQuestionsError, setResumeQuestionsError] = useState('');

  // Derived Problem Status Map
  const problemStatus = useMemo(() => {
    return progress?.problem_status || {};
  }, [progress]);

  // Active question object
  const activeQuestion = useMemo(() => {
    if (!activeQuestionId) return null;
    return questions.find((q) => q.id === activeQuestionId) || null;
  }, [activeQuestionId, questions]);

  // Open and sync question practice workspace cleanly without cascading effect setState
  const handleOpenQuestion = useCallback(
    (questionId) => {
      setActiveQuestionId(questionId);
      const saved = problemStatus[questionId];
      setQuestionNotes(saved?.notes || '');
      if (saved && saved.selected_option !== undefined && saved.selected_option !== null) {
        setSelectedOption(saved.selected_option);
        setAnswerSubmitted(true);
      } else {
        setSelectedOption(null);
        setAnswerSubmitted(false);
      }
    },
    [problemStatus]
  );

  // Fetch initial data on mount
  useEffect(() => {
    let isCurrent = true;
    const fetchInitialData = async () => {
      try {
        const [questionsRes, progressRes, resumesRes] = await Promise.allSettled([
          api.interviewPrep.questions(),
          api.interviewPrep.getProgress(),
          api.resumes.list(),
        ]);
        if (!isCurrent) return;

        if (questionsRes.status === 'fulfilled' && questionsRes.value) {
          const data = questionsRes.value;
          const combined = [
            ...(data.aptitude || []),
            ...(data.reasoning || []),
            ...(data.dsa || []),
          ];
          if (combined.length > 0) {
            setQuestions(combined);
          }
        }

        if (progressRes.status === 'fulfilled' && progressRes.value) {
          setProgress(progressRes.value);
        }

        if (resumesRes.status === 'fulfilled' && Array.isArray(resumesRes.value)) {
          setUserResumes(resumesRes.value);
          if (resumesRes.value.length > 0 && !selectedResumeId) {
            setSelectedResumeId(resumesRes.value[0].id);
          }
        }
      } catch (err) {
        if (isCurrent) {
          setLoadError(err?.message || 'Failed to sync with interview practice server.');
        }
      } finally {
        if (isCurrent) {
          setLoading(false);
        }
      }
    };

    fetchInitialData();
    return () => {
      isCurrent = false;
    };
  }, [selectedResumeId]);

  // Manual refresh handler
  const handleRefresh = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [questionsRes, progressRes, resumesRes] = await Promise.allSettled([
        api.interviewPrep.questions(),
        api.interviewPrep.getProgress(),
        api.resumes.list(),
      ]);

      if (questionsRes.status === 'fulfilled' && questionsRes.value) {
        const data = questionsRes.value;
        const combined = [
          ...(data.aptitude || []),
          ...(data.reasoning || []),
          ...(data.dsa || []),
        ];
        if (combined.length > 0) {
          setQuestions(combined);
        }
      }

      if (progressRes.status === 'fulfilled' && progressRes.value) {
        setProgress(progressRes.value);
      }

      if (resumesRes.status === 'fulfilled' && Array.isArray(resumesRes.value)) {
        setUserResumes(resumesRes.value);
      }
    } catch (err) {
      setLoadError(err?.message || 'Failed to sync with interview practice server.');
    } finally {
      setLoading(false);
    }
  };

  // Real aggregate statistics calculated strictly from stored data
  const stats = useMemo(() => {
    const statusVals = Object.values(problemStatus).filter((v) => typeof v === 'object' && v !== null);

    const solvedCount = statusVals.filter((v) => v.status === 'solved').length;
    const attemptedCount = statusVals.filter((v) => v.status === 'attempted' || v.status === 'solved').length;
    const needsRevisionCount = statusVals.filter((v) => v.status === 'needs_revision').length;

    const objectiveEvals = statusVals.filter((v) => v.is_correct !== undefined && v.is_correct !== null);
    const correctObjective = objectiveEvals.filter((v) => v.is_correct === true).length;
    const accuracy = objectiveEvals.length > 0 ? Math.round((correctObjective / objectiveEvals.length) * 100) : 0;

    // Per category breakdown
    const aptQuestions = questions.filter((q) => q.category === 'aptitude');
    const aptSolved = aptQuestions.filter((q) => problemStatus[q.id]?.status === 'solved').length;

    const reasonQuestions = questions.filter((q) => q.category === 'reasoning');
    const reasonSolved = reasonQuestions.filter((q) => problemStatus[q.id]?.status === 'solved').length;

    const dsaProblems = questions.filter((q) => q.category === 'dsa');
    const dsaSolved = dsaProblems.filter((q) => problemStatus[q.id]?.status === 'solved').length;

    return {
      totalQuestions: questions.length,
      solvedCount,
      attemptedCount,
      needsRevisionCount,
      objectiveAccuracy: accuracy,
      objectiveAnswered: objectiveEvals.length,
      aptitude: { total: aptQuestions.length, solved: aptSolved },
      reasoning: { total: reasonQuestions.length, solved: reasonSolved },
      dsa: { total: dsaProblems.length, solved: dsaSolved },
    };
  }, [problemStatus, questions]);

  // Topics available for the active category
  const availableTopics = useMemo(() => {
    if (activeCategory === 'aptitude') return APTITUDE_TOPICS;
    if (activeCategory === 'reasoning') return REASONING_TOPICS;
    if (activeCategory === 'dsa') return DSA_TOPICS;
    return [...APTITUDE_TOPICS, ...REASONING_TOPICS, ...DSA_TOPICS];
  }, [activeCategory]);

  // Filtered & Sorted Question List
  const filteredQuestions = useMemo(() => {
    let result = [...questions];

    // 1. Category Filter
    if (['aptitude', 'reasoning', 'dsa'].includes(activeCategory)) {
      result = result.filter((q) => q.category === activeCategory);
    }

    // 2. Search Query (Title, Statement, Topic, Company)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.question?.toLowerCase().includes(q) ||
          item.statement?.toLowerCase().includes(q) ||
          item.topic_name?.toLowerCase().includes(q) ||
          (Array.isArray(item.company_tags) && item.company_tags.some((tag) => tag.toLowerCase().includes(q)))
      );
    }

    // 3. Topic Filter
    if (selectedTopic !== 'all') {
      result = result.filter((item) => item.topic === selectedTopic);
    }

    // 4. Difficulty Filter
    if (selectedDifficulty !== 'All') {
      result = result.filter((item) => item.difficulty?.toLowerCase() === selectedDifficulty.toLowerCase());
    }

    // 5. Status Filter
    if (selectedStatus !== 'All') {
      result = result.filter((item) => {
        const curr = problemStatus[item.id]?.status || 'not_started';
        if (selectedStatus === 'Unattempted') return curr === 'not_started';
        if (selectedStatus === 'Attempted') return curr === 'attempted';
        if (selectedStatus === 'Solved') return curr === 'solved';
        if (selectedStatus === 'Needs Revision') return curr === 'needs_revision';
        return true;
      });
    }

    // 6. Sorting
    if (sortBy === 'difficulty_asc') {
      const rank = { easy: 1, medium: 2, hard: 3 };
      result.sort((a, b) => (rank[a.difficulty?.toLowerCase()] || 0) - (rank[b.difficulty?.toLowerCase()] || 0));
    } else if (sortBy === 'difficulty_desc') {
      const rank = { easy: 1, medium: 2, hard: 3 };
      result.sort((a, b) => (rank[b.difficulty?.toLowerCase()] || 0) - (rank[a.difficulty?.toLowerCase()] || 0));
    } else if (sortBy === 'title_asc') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    }

    return result;
  }, [questions, activeCategory, searchQuery, selectedTopic, selectedDifficulty, selectedStatus, sortBy, problemStatus]);

  // Pagination
  const totalPages = Math.ceil(filteredQuestions.length / PAGE_SIZE) || 1;
  const paginatedQuestions = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, page]);

  // Questions needing revision list for the Progress view
  const needsRevisionQuestions = useMemo(() => {
    return questions.filter((q) => problemStatus[q.id]?.status === 'needs_revision');
  }, [questions, problemStatus]);

  // Recently practiced questions
  const recentlyPracticedQuestions = useMemo(() => {
    return questions
      .filter((q) => problemStatus[q.id]?.updated_at)
      .sort((a, b) => {
        const tA = new Date(problemStatus[a.id].updated_at).getTime();
        const tB = new Date(problemStatus[b.id].updated_at).getTime();
        return tB - tA;
      })
      .slice(0, 8);
  }, [questions, problemStatus]);

  // Update Problem Status Helper
  const handleUpdateStatus = async (problemId, newStatus, extra = {}) => {
    try {
      const payload = {
        status: newStatus,
        notes: questionNotes,
        ...extra,
      };
      const updated = await api.interviewPrep.updateProblem(problemId, payload);
      setProgress(updated);
      setStatusMessage({ type: 'success', text: `Status updated to ${newStatus.replace('_', ' ')}.` });
      setTimeout(() => setStatusMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to update problem status.' });
    }
  };

  // Submit Answer for MCQ (Aptitude & Reasoning)
  const handleSubmitAnswer = async () => {
    if (selectedOption === null || !activeQuestion) return;
    const isCorrect = selectedOption === activeQuestion.correct_answer;
    setAnswerSubmitted(true);

    const newStatus = isCorrect ? 'solved' : 'attempted';
    await handleUpdateStatus(activeQuestion.id, newStatus, {
      selected_option: selectedOption,
      is_correct: isCorrect,
    });
  };

  // Save Notes Handler
  const handleSaveNotes = async () => {
    if (!activeQuestion) return;
    setSavingNote(true);
    const currStatus = problemStatus[activeQuestion.id]?.status || 'attempted';
    try {
      await handleUpdateStatus(activeQuestion.id, currStatus, {
        notes: questionNotes,
      });
      setStatusMessage({ type: 'success', text: 'Study notes saved successfully.' });
      setTimeout(() => setStatusMessage({ type: '', text: '' }), 3000);
    } finally {
      setSavingNote(false);
    }
  };

  // Navigate between questions in practice mode
  const handleNextQuestion = () => {
    if (!activeQuestion) return;
    const currentIndex = filteredQuestions.findIndex((q) => q.id === activeQuestion.id);
    if (currentIndex >= 0 && currentIndex < filteredQuestions.length - 1) {
      handleOpenQuestion(filteredQuestions[currentIndex + 1].id);
    }
  };

  const handlePrevQuestion = () => {
    if (!activeQuestion) return;
    const currentIndex = filteredQuestions.findIndex((q) => q.id === activeQuestion.id);
    if (currentIndex > 0) {
      handleOpenQuestion(filteredQuestions[currentIndex - 1].id);
    }
  };

  // Evaluate AI practice response
  const handleEvaluatePracticeAnswer = async () => {
    if (!practiceAnswer.trim()) return;
    setEvaluatingPractice(true);
    setPracticeError('');
    setPracticeFeedback(null);
    try {
      const res = await api.interviewPrep.feedback({
        question: practiceQuestion,
        candidate_answer: practiceAnswer,
        interview_type: practiceInterviewType,
      });
      setPracticeFeedback(res);
    } catch (err) {
      setPracticeError(err?.message || 'Failed to evaluate interview answer.');
    } finally {
      setEvaluatingPractice(false);
    }
  };

  // Generate resume-based interview questions
  const handleGenerateResumeQuestions = async () => {
    if (!selectedResumeId) return;
    setGeneratingResumeQuestions(true);
    setResumeQuestionsError('');
    setResumeQuestionsResult(null);
    try {
      const res = await api.interviewPrep.resumeQuestions({
        resume_id: Number(selectedResumeId),
      });
      setResumeQuestionsResult(res);
    } catch (err) {
      setResumeQuestionsError(err?.message || 'Failed to generate resume interview questions.');
    } finally {
      setGeneratingResumeQuestions(false);
    }
  };

  return (
    <div className="interview-prep-page">
      <div className="interview-prep-container">
        {/* Top Header */}
        <div className="interview-header-section">
          <div className="tools-badge-chip">
            <Target size={14} className="badge-sparkle-icon" />
            <span>LeetCode &amp; GfG Standard Practice Platform</span>
          </div>
          <h1 className="interview-prep-title">Interview Preparation</h1>
          <p className="interview-prep-subtitle">
            Master quantitative aptitude, logical reasoning, and core data structures &amp; algorithms.
            Practice authentic interview questions with verified explanations, step-by-step logic, and real progress tracking.
          </p>

          {/* Real Global Progress Metric Pills */}
          <div className="practice-metrics-bar">
            <div className="metric-pill">
              <span className="metric-label">Attempted</span>
              <span className="metric-value">{stats.attemptedCount}</span>
            </div>
            <div className="metric-pill highlight-green">
              <span className="metric-label">Solved</span>
              <span className="metric-value">{stats.solvedCount}</span>
            </div>
            <div className="metric-pill highlight-blue">
              <span className="metric-label">Objective Accuracy</span>
              <span className="metric-value">
                {stats.objectiveAnswered > 0 ? `${stats.objectiveAccuracy}%` : 'N/A'}
              </span>
            </div>
            <div className="metric-pill highlight-red">
              <span className="metric-label">Needs Revision</span>
              <span className="metric-value">{stats.needsRevisionCount}</span>
            </div>
            <div className="metric-pill">
              <span className="metric-label">Total Question Bank</span>
              <span className="metric-value">{stats.totalQuestions}</span>
            </div>
          </div>
        </div>

        {/* Status Toast Banner */}
        {statusMessage.text && (
          <div className={`status-toast-banner ${statusMessage.type}`} role="status">
            {statusMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Global Loading / Error States */}
        {loading && (
          <div className="practice-loading-state" role="status">
            <div className="spinner" />
            <p>Loading curated interview question bank and tracking metrics...</p>
          </div>
        )}

        {loadError && !loading && (
          <div className="practice-error-state" role="alert">
            <AlertCircle size={24} />
            <div>
              <h4>Could not load interview question data</h4>
              <p>{loadError}</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {!loading && !loadError && (
          <>
            {/* Three Prominent Category Cards (Dashboard View) */}
            {!activeQuestionId && activeCategory === 'all' && (
              <div className="practice-categories-grid">
                {/* 1. Aptitude */}
                <div
                  className="practice-category-card aptitude-card"
                  onClick={() => {
                    setActiveCategory('aptitude');
                    setSelectedTopic('all');
                    setPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveCategory('aptitude');
                      setSelectedTopic('all');
                      setPage(1);
                    }
                  }}
                >
                  <div className="card-badge-row">
                    <span className="category-kind-badge apt-badge">Quantitative</span>
                    <span className="count-pill">
                      {stats.aptitude.solved} / {stats.aptitude.total} Solved
                    </span>
                  </div>
                  <div className="category-card-icon-box apt-icon-box">
                    <Brain size={24} />
                  </div>
                  <h3 className="category-card-title">Aptitude</h3>
                  <p className="category-card-desc">
                    Percentages, Profit &amp; Loss, Ratio &amp; Proportion, Time &amp; Work, Speed &amp; Distance,
                    Probability, and Permutations.
                  </p>
                  <div className="category-card-footer">
                    <span className="action-text">Start Practicing Aptitude</span>
                    <ArrowRight size={16} className="arrow-icon" />
                  </div>
                </div>

                {/* 2. Logical Reasoning */}
                <div
                  className="practice-category-card reasoning-card"
                  onClick={() => {
                    setActiveCategory('reasoning');
                    setSelectedTopic('all');
                    setPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveCategory('reasoning');
                      setSelectedTopic('all');
                      setPage(1);
                    }
                  }}
                >
                  <div className="card-badge-row">
                    <span className="category-kind-badge reason-badge">Analytical</span>
                    <span className="count-pill">
                      {stats.reasoning.solved} / {stats.reasoning.total} Solved
                    </span>
                  </div>
                  <div className="category-card-icon-box reason-icon-box">
                    <Compass size={24} />
                  </div>
                  <h3 className="category-card-title">Logical Reasoning</h3>
                  <p className="category-card-desc">
                    Number &amp; Letter Series, Analogies, Coding &amp; Decoding, Blood Relations, Direction Sense,
                    Syllogisms, and Puzzles.
                  </p>
                  <div className="category-card-footer">
                    <span className="action-text">Start Practicing Reasoning</span>
                    <ArrowRight size={16} className="arrow-icon" />
                  </div>
                </div>

                {/* 3. DSA */}
                <div
                  className="practice-category-card dsa-card"
                  onClick={() => {
                    setActiveCategory('dsa');
                    setSelectedTopic('all');
                    setPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setActiveCategory('dsa');
                      setSelectedTopic('all');
                      setPage(1);
                    }
                  }}
                >
                  <div className="card-badge-row">
                    <span className="category-kind-badge dsa-badge">Technical</span>
                    <span className="count-pill">
                      {stats.dsa.solved} / {stats.dsa.total} Solved
                    </span>
                  </div>
                  <div className="category-card-icon-box dsa-icon-box">
                    <Code2 size={24} />
                  </div>
                  <h3 className="category-card-title">Data Structures &amp; Algorithms</h3>
                  <p className="category-card-desc">
                    Arrays, Dynamic Programming, Graphs, Trees, Heaps, and Binary Search curated with public company tags.
                  </p>
                  <div className="category-card-footer">
                    <span className="action-text">Start Practicing DSA</span>
                    <ArrowRight size={16} className="arrow-icon" />
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Tabs Strip */}
            <div className="practice-nav-tabs" role="tablist">
              <button
                type="button"
                className={`practice-tab-pill ${activeCategory === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory('all');
                  setActiveQuestionId(null);
                  setSelectedTopic('all');
                  setPage(1);
                }}
              >
                <Layers size={15} />
                <span>All Practice</span>
                <span className="tab-count-chip">{stats.totalQuestions}</span>
              </button>

              <button
                type="button"
                className={`practice-tab-pill ${activeCategory === 'aptitude' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory('aptitude');
                  setActiveQuestionId(null);
                  setSelectedTopic('all');
                  setPage(1);
                }}
              >
                <Brain size={15} />
                <span>Aptitude</span>
                <span className="tab-count-chip">{stats.aptitude.total}</span>
              </button>

              <button
                type="button"
                className={`practice-tab-pill ${activeCategory === 'reasoning' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory('reasoning');
                  setActiveQuestionId(null);
                  setSelectedTopic('all');
                  setPage(1);
                }}
              >
                <Compass size={15} />
                <span>Logical Reasoning</span>
                <span className="tab-count-chip">{stats.reasoning.total}</span>
              </button>

              <button
                type="button"
                className={`practice-tab-pill ${activeCategory === 'dsa' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory('dsa');
                  setActiveQuestionId(null);
                  setSelectedTopic('all');
                  setPage(1);
                }}
              >
                <Code2 size={15} />
                <span>DSA Problems</span>
                <span className="tab-count-chip">{stats.dsa.total}</span>
              </button>

              <button
                type="button"
                className={`practice-tab-pill ${activeCategory === 'progress' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory('progress');
                  setActiveQuestionId(null);
                }}
              >
                <BarChart2 size={15} />
                <span>My Progress</span>
                {stats.needsRevisionCount > 0 && (
                  <span className="tab-count-chip badge-alert">{stats.needsRevisionCount} Needs Rev</span>
                )}
              </button>

              <button
                type="button"
                className={`practice-tab-pill ${activeCategory === 'ai_practice' ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory('ai_practice');
                  setActiveQuestionId(null);
                }}
              >
                <Sparkles size={15} />
                <span>AI Mock Practice</span>
              </button>
            </div>

            {/* VIEW A: DEDICATED QUESTION PRACTICE WORKSPACE */}
            {activeQuestionId && activeQuestion && (
              <div className="question-workspace-view">
                {/* Top Workspace Header Bar */}
                <div className="workspace-header-bar">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setActiveQuestionId(null)}
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Question Library</span>
                  </button>

                  <div className="workspace-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={handlePrevQuestion}
                      disabled={filteredQuestions.findIndex((q) => q.id === activeQuestion.id) <= 0}
                    >
                      <ArrowLeft size={14} /> Previous
                    </button>
                    <span className="question-index-meta">
                      {filteredQuestions.findIndex((q) => q.id === activeQuestion.id) + 1} of{' '}
                      {filteredQuestions.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={handleNextQuestion}
                      disabled={
                        filteredQuestions.findIndex((q) => q.id === activeQuestion.id) >=
                        filteredQuestions.length - 1
                      }
                    >
                      Next <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                {/* Main Question Panel */}
                <div className="question-detail-card">
                  <div className="question-header-row">
                    <div className="header-chips">
                      <span className={`category-tag ${activeQuestion.category}`}>
                        {activeQuestion.category_name || activeQuestion.category.toUpperCase()}
                      </span>
                      <span className={`difficulty-badge ${activeQuestion.difficulty?.toLowerCase()}`}>
                        {activeQuestion.difficulty}
                      </span>
                      <span className="topic-chip">{activeQuestion.topic_name}</span>
                    </div>

                    <div className="status-control-group">
                      <label htmlFor="problem-status-select" className="status-label">Status:</label>
                      <select
                        id="problem-status-select"
                        className="form-select select-xs"
                        value={problemStatus[activeQuestion.id]?.status || 'not_started'}
                        onChange={(e) => handleUpdateStatus(activeQuestion.id, e.target.value)}
                      >
                        <option value="not_started">Unattempted</option>
                        <option value="attempted">Attempted</option>
                        <option value="solved">Solved ✓</option>
                        <option value="needs_revision">Needs Revision ⚠️</option>
                      </select>
                    </div>
                  </div>

                  <h2 className="question-detail-title">{activeQuestion.title}</h2>

                  {/* 1. APTITUDE OR REASONING MCQ WORKSPACE */}
                  {activeQuestion.category !== 'dsa' && (
                    <div className="mcq-practice-container">
                      <div className="question-prompt-box">
                        <p className="question-statement-text">{activeQuestion.question}</p>
                      </div>

                      {/* Options List */}
                      <div className="options-selection-list" role="radiogroup" aria-label="Multiple choice answers">
                        {activeQuestion.options?.map((opt, idx) => {
                          const isSelected = selectedOption === idx;
                          const isCorrect = answerSubmitted && idx === activeQuestion.correct_answer;
                          const isWrong = answerSubmitted && isSelected && !isCorrect;

                          let optionClass = 'mcq-option-card';
                          if (isSelected) optionClass += ' selected';
                          if (isCorrect) optionClass += ' correct-option';
                          if (isWrong) optionClass += ' wrong-option';

                          const optionLetter = String.fromCharCode(65 + idx);

                          return (
                            <div
                              key={idx}
                              className={optionClass}
                              onClick={() => {
                                if (!answerSubmitted) setSelectedOption(idx);
                              }}
                              role="radio"
                              aria-checked={isSelected}
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === ' ' || e.key === 'Enter') {
                                  if (!answerSubmitted) setSelectedOption(idx);
                                }
                              }}
                            >
                              <span className="option-indicator">{optionLetter}</span>
                              <span className="option-text">{opt}</span>
                              {isCorrect && <Check size={18} className="option-state-icon correct" />}
                              {isWrong && <X size={18} className="option-state-icon wrong" />}
                            </div>
                          );
                        })}
                      </div>

                      {/* Submit / Reset Actions */}
                      <div className="mcq-actions-bar">
                        {!answerSubmitted ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            disabled={selectedOption === null}
                            onClick={handleSubmitAnswer}
                          >
                            <Check size={16} /> Submit Answer
                          </button>
                        ) : (
                          <div className="post-submit-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setSelectedOption(null);
                                setAnswerSubmitted(false);
                              }}
                            >
                              <RotateCcw size={14} /> Try Again
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                problemStatus[activeQuestion.id]?.status === 'needs_revision'
                                  ? 'btn-danger'
                                  : 'btn-secondary'
                              }`}
                              onClick={() =>
                                handleUpdateStatus(
                                  activeQuestion.id,
                                  problemStatus[activeQuestion.id]?.status === 'needs_revision'
                                    ? 'attempted'
                                    : 'needs_revision'
                                )
                              }
                            >
                              <Bookmark size={14} />
                              {problemStatus[activeQuestion.id]?.status === 'needs_revision'
                                ? 'Flagged for Revision'
                                : 'Mark for Revision'}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Explanation Feedback Drawer */}
                      {answerSubmitted && (
                        <div
                          className={`mcq-feedback-panel ${
                            selectedOption === activeQuestion.correct_answer ? 'correct' : 'incorrect'
                          }`}
                        >
                          <div className="feedback-header">
                            {selectedOption === activeQuestion.correct_answer ? (
                              <>
                                <CheckCircle2 size={20} className="feedback-icon correct" />
                                <h4>Correct Answer! Excellent job.</h4>
                              </>
                            ) : (
                              <>
                                <AlertTriangle size={20} className="feedback-icon wrong" />
                                <h4>
                                  Incorrect. Correct choice is{' '}
                                  {String.fromCharCode(65 + activeQuestion.correct_answer)}:{' '}
                                  {activeQuestion.options[activeQuestion.correct_answer]}
                                </h4>
                              </>
                            )}
                          </div>
                          <div className="explanation-body">
                            <h5>Detailed Step-by-Step Solution:</h5>
                            <p>{activeQuestion.explanation}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2. DSA PROBLEM WORKSPACE */}
                  {activeQuestion.category === 'dsa' && (
                    <div className="dsa-practice-container">
                      {/* Problem Statement */}
                      <div className="dsa-section-block">
                        <h4 className="dsa-section-heading">Problem Description</h4>
                        <p className="dsa-statement-body">{activeQuestion.statement || activeQuestion.summary}</p>
                      </div>

                      {/* Examples */}
                      {Array.isArray(activeQuestion.examples) && activeQuestion.examples.length > 0 && (
                        <div className="dsa-section-block">
                          <h4 className="dsa-section-heading">Examples</h4>
                          <div className="dsa-examples-list">
                            {activeQuestion.examples.map((ex, i) => (
                              <div key={i} className="example-box">
                                <span className="example-number">Example {i + 1}:</span>
                                <div className="example-io">
                                  <div>
                                    <strong>Input:</strong> <code>{ex.input}</code>
                                  </div>
                                  <div>
                                    <strong>Output:</strong> <code>{ex.output}</code>
                                  </div>
                                  {ex.explanation && (
                                    <div className="example-exp">
                                      <strong>Explanation:</strong> {ex.explanation}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Constraints */}
                      {Array.isArray(activeQuestion.constraints) && activeQuestion.constraints.length > 0 && (
                        <div className="dsa-section-block">
                          <h4 className="dsa-section-heading">Constraints</h4>
                          <ul className="dsa-constraints-list">
                            {activeQuestion.constraints.map((c, i) => (
                              <li key={i}>
                                <code>{c}</code>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Company Tags */}
                      {Array.isArray(activeQuestion.company_tags) && activeQuestion.company_tags.length > 0 && (
                        <div className="dsa-section-block">
                          <h4 className="dsa-section-heading">Reported Company Interviews</h4>
                          <div className="company-tags-row">
                            {activeQuestion.company_tags.map((tag, i) => (
                              <span key={i} className="company-tag-chip">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* External Practice Action */}
                      <div className="dsa-action-toolbar">
                        {activeQuestion.practice_url ? (
                          <a
                            href={activeQuestion.practice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary"
                          >
                            <span>Practice on LeetCode / External Judge</span>
                            <ExternalLink size={15} />
                          </a>
                        ) : null}

                        <button
                          type="button"
                          className={`btn ${
                            problemStatus[activeQuestion.id]?.status === 'solved'
                              ? 'btn-success'
                              : 'btn-secondary'
                          }`}
                          onClick={() =>
                            handleUpdateStatus(
                              activeQuestion.id,
                              problemStatus[activeQuestion.id]?.status === 'solved'
                                ? 'attempted'
                                : 'solved'
                            )
                          }
                        >
                          <Check size={15} />
                          {problemStatus[activeQuestion.id]?.status === 'solved'
                            ? 'Marked as Solved'
                            : 'Mark as Solved'}
                        </button>

                        <button
                          type="button"
                          className={`btn ${
                            problemStatus[activeQuestion.id]?.status === 'needs_revision'
                              ? 'btn-danger'
                              : 'btn-ghost'
                          }`}
                          onClick={() =>
                            handleUpdateStatus(
                              activeQuestion.id,
                              problemStatus[activeQuestion.id]?.status === 'needs_revision'
                                ? 'attempted'
                                : 'needs_revision'
                            )
                          }
                        >
                          <Bookmark size={15} />
                          {problemStatus[activeQuestion.id]?.status === 'needs_revision'
                            ? 'Flagged for Revision'
                            : 'Needs Revision'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Shared Study & Complexity Notes Drawer */}
                  <div className="personal-notes-drawer">
                    <div className="notes-header">
                      <div className="notes-title">
                        <FileText size={16} />
                        <span>Personal Study &amp; Complexity Notes</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={handleSaveNotes}
                        disabled={savingNote}
                      >
                        <Save size={13} /> {savingNote ? 'Saving...' : 'Save Notes'}
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      className="form-textarea notes-textarea"
                      placeholder="Write your approach notes, time/space complexity (e.g. O(N) time, O(1) space), edge cases to remember, or key formula..."
                      value={questionNotes}
                      onChange={(e) => setQuestionNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* VIEW B: MAIN QUESTION BROWSING INTERFACE */}
            {!activeQuestionId && ['all', 'aptitude', 'reasoning', 'dsa'].includes(activeCategory) && (
              <div className="question-library-section">
                {/* Search & Filter Toolbar */}
                <div className="library-toolbar-card">
                  {/* Search Input Box */}
                  <div className="toolbar-search-box">
                    <Search size={18} className="search-icon" />
                    <input
                      type="text"
                      className="search-input"
                      placeholder="Search questions by keyword, topic, or company tag (e.g., 'profit', 'two sum', 'Google')..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="clear-search-btn"
                        onClick={() => {
                          setSearchQuery('');
                          setPage(1);
                        }}
                        aria-label="Clear search"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {/* Filters Row */}
                  <div className="toolbar-filters-row">
                    {/* Topic Filter */}
                    <div className="filter-select-group">
                      <label htmlFor="filter-topic">Topic:</label>
                      <select
                        id="filter-topic"
                        className="form-select select-sm"
                        value={selectedTopic}
                        onChange={(e) => {
                          setSelectedTopic(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="all">All Topics ({availableTopics.length})</option>
                        {availableTopics.map((t) => (
                          <option key={t.slug} value={t.slug}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Difficulty Filter */}
                    <div className="filter-select-group">
                      <label htmlFor="filter-difficulty">Difficulty:</label>
                      <select
                        id="filter-difficulty"
                        className="form-select select-sm"
                        value={selectedDifficulty}
                        onChange={(e) => {
                          setSelectedDifficulty(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="All">All Difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>

                    {/* Status Filter */}
                    <div className="filter-select-group">
                      <label htmlFor="filter-status">Status:</label>
                      <select
                        id="filter-status"
                        className="form-select select-sm"
                        value={selectedStatus}
                        onChange={(e) => {
                          setSelectedStatus(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="All">All Statuses</option>
                        <option value="Unattempted">Unattempted</option>
                        <option value="Attempted">Attempted</option>
                        <option value="Solved">Solved</option>
                        <option value="Needs Revision">Needs Revision</option>
                      </select>
                    </div>

                    {/* Sort Filter */}
                    <div className="filter-select-group">
                      <label htmlFor="filter-sort">Sort:</label>
                      <select
                        id="filter-sort"
                        className="form-select select-sm"
                        value={sortBy}
                        onChange={(e) => {
                          setSortBy(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="default">Default Order</option>
                        <option value="difficulty_asc">Difficulty (Easy → Hard)</option>
                        <option value="difficulty_desc">Difficulty (Hard → Easy)</option>
                        <option value="title_asc">Title (A → Z)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Filter Results Meta */}
                <div className="results-meta-strip">
                  <span className="results-count">
                    Showing <strong>{filteredQuestions.length}</strong> matching questions
                  </span>
                  {(selectedTopic !== 'all' || selectedDifficulty !== 'All' || selectedStatus !== 'All' || searchQuery) && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs clear-all-filters"
                      onClick={() => {
                        setSelectedTopic('all');
                        setSelectedDifficulty('All');
                        setSelectedStatus('All');
                        setSearchQuery('');
                        setSortBy('default');
                        setPage(1);
                      }}
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                {/* Empty State */}
                {filteredQuestions.length === 0 && (
                  <div className="practice-empty-state">
                    <div className="empty-icon-wrap">
                      <HelpCircle size={32} />
                    </div>
                    <h3>No Questions Found</h3>
                    <p>No questions matched your current filter or search criteria. Try relaxing your filters.</p>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setSelectedTopic('all');
                        setSelectedDifficulty('All');
                        setSelectedStatus('All');
                        setSearchQuery('');
                        setSortBy('default');
                        setPage(1);
                      }}
                    >
                      Clear All Filters
                    </button>
                  </div>
                )}

                {/* Question Cards Grid */}
                <div className="question-cards-grid">
                  {paginatedQuestions.map((q) => {
                    const statusEntry = problemStatus[q.id];
                    const status = statusEntry?.status || 'not_started';

                    let statusBadgeClass = 'status-tag unattempted';
                    let statusLabel = 'Unattempted';
                    if (status === 'solved') {
                      statusBadgeClass = 'status-tag solved';
                      statusLabel = 'Solved ✓';
                    } else if (status === 'attempted') {
                      statusBadgeClass = 'status-tag attempted';
                      statusLabel = 'Attempted';
                    } else if (status === 'needs_revision') {
                      statusBadgeClass = 'status-tag revision';
                      statusLabel = 'Needs Revision ⚠️';
                    }

                    return (
                      <div
                        key={q.id}
                        className={`interview-question-card ${q.category}`}
                        onClick={() => handleOpenQuestion(q.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleOpenQuestion(q.id);
                        }}
                      >
                        <div className="card-top-meta">
                          <div className="tag-badges-cluster">
                            <span className={`category-tag ${q.category}`}>
                              {q.category_name || q.category.toUpperCase()}
                            </span>
                            <span className={`difficulty-badge ${q.difficulty?.toLowerCase()}`}>
                              {q.difficulty}
                            </span>
                            <span className="topic-sub-tag">{q.topic_name}</span>
                          </div>

                          <span className={statusBadgeClass}>{statusLabel}</span>
                        </div>

                        <h3 className="card-question-title">{q.title}</h3>

                        <p className="card-question-excerpt">
                          {q.question || q.statement || q.summary}
                        </p>

                        {Array.isArray(q.company_tags) && q.company_tags.length > 0 && (
                          <div className="card-company-tags">
                            {q.company_tags.slice(0, 3).map((tag, idx) => (
                              <span key={idx} className="company-tiny-chip">
                                {tag}
                              </span>
                            ))}
                            {q.company_tags.length > 3 && (
                              <span className="company-more">+{q.company_tags.length - 3}</span>
                            )}
                          </div>
                        )}

                        <div className="card-bottom-actions">
                          <span className="practice-cta">
                            {q.category === 'dsa' ? 'View Problem' : 'Practice Question'}
                          </span>
                          <ChevronRight size={16} className="chevron-arrow" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="pagination-bar">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      <ArrowLeft size={14} /> Previous
                    </button>
                    <span className="page-indicator">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Next <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* VIEW C: USER PRACTICE PROGRESS OVERVIEW */}
            {activeCategory === 'progress' && (
              <div className="progress-overview-section">
                <div className="progress-overview-header">
                  <h2>Your Interview Preparation Tracking</h2>
                  <p>
                    All metrics and milestones below are calculated directly from your actual recorded practice attempts.
                  </p>
                </div>

                {/* Accuracy & Solved Progress Strip */}
                <div className="progress-summary-cards">
                  <div className="stat-card">
                    <div className="stat-icon-wrap green">
                      <CheckCircle2 size={24} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-num">{stats.solvedCount}</span>
                      <span className="stat-desc">Questions Solved</span>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon-wrap blue">
                      <TrendingUp size={24} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-num">{stats.attemptedCount}</span>
                      <span className="stat-desc">Questions Attempted</span>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon-wrap purple">
                      <Target size={24} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-num">
                        {stats.objectiveAnswered > 0 ? `${stats.objectiveAccuracy}%` : 'N/A'}
                      </span>
                      <span className="stat-desc">
                        Objective Accuracy ({stats.objectiveAnswered} answered)
                      </span>
                    </div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon-wrap red">
                      <AlertTriangle size={24} />
                    </div>
                    <div className="stat-info">
                      <span className="stat-num">{stats.needsRevisionCount}</span>
                      <span className="stat-desc">Needs Revision</span>
                    </div>
                  </div>
                </div>

                {/* Category Breakdown Progress Bars */}
                <div className="category-breakdown-card">
                  <h3 className="section-title">Category Completion</h3>
                  <div className="category-bars-list">
                    {/* Aptitude */}
                    <div className="cat-bar-item">
                      <div className="cat-bar-header">
                        <span className="cat-name">Quantitative Aptitude</span>
                        <span className="cat-ratio">
                          {stats.aptitude.solved} / {stats.aptitude.total} Solved (
                          {stats.aptitude.total > 0
                            ? Math.round((stats.aptitude.solved / stats.aptitude.total) * 100)
                            : 0}
                          %)
                        </span>
                      </div>
                      <div className="cat-bar-track">
                        <div
                          className="cat-bar-fill apt-fill"
                          style={{
                            width: `${
                              stats.aptitude.total > 0
                                ? (stats.aptitude.solved / stats.aptitude.total) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Logical Reasoning */}
                    <div className="cat-bar-item">
                      <div className="cat-bar-header">
                        <span className="cat-name">Logical Reasoning</span>
                        <span className="cat-ratio">
                          {stats.reasoning.solved} / {stats.reasoning.total} Solved (
                          {stats.reasoning.total > 0
                            ? Math.round((stats.reasoning.solved / stats.reasoning.total) * 100)
                            : 0}
                          %)
                        </span>
                      </div>
                      <div className="cat-bar-track">
                        <div
                          className="cat-bar-fill reason-fill"
                          style={{
                            width: `${
                              stats.reasoning.total > 0
                                ? (stats.reasoning.solved / stats.reasoning.total) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* DSA */}
                    <div className="cat-bar-item">
                      <div className="cat-bar-header">
                        <span className="cat-name">Data Structures &amp; Algorithms (DSA)</span>
                        <span className="cat-ratio">
                          {stats.dsa.solved} / {stats.dsa.total} Solved (
                          {stats.dsa.total > 0
                            ? Math.round((stats.dsa.solved / stats.dsa.total) * 100)
                            : 0}
                          %)
                        </span>
                      </div>
                      <div className="cat-bar-track">
                        <div
                          className="cat-bar-fill dsa-fill"
                          style={{
                            width: `${
                              stats.dsa.total > 0
                                ? (stats.dsa.solved / stats.dsa.total) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Needs Revision List */}
                <div className="revision-panel-card">
                  <div className="panel-header-row">
                    <h3 className="section-title">
                      <Bookmark size={18} className="icon-red" />
                      <span>Questions Needing Revision ({needsRevisionQuestions.length})</span>
                    </h3>
                  </div>

                  {needsRevisionQuestions.length === 0 ? (
                    <p className="empty-panel-text">
                      No questions currently flagged for revision. Click &ldquo;Mark for Revision&rdquo; on any question to add it to this review checklist.
                    </p>
                  ) : (
                    <div className="revision-items-list">
                      {needsRevisionQuestions.map((q) => (
                        <div
                          key={q.id}
                          className="revision-item-row"
                          onClick={() => handleOpenQuestion(q.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleOpenQuestion(q.id);
                          }}
                        >
                          <div className="item-meta">
                            <span className={`category-tag ${q.category}`}>{q.category}</span>
                            <span className="item-title">{q.title}</span>
                          </div>
                          <span className="jump-link">
                            Practice Now <ArrowRight size={14} />
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recently Practiced Questions */}
                <div className="recent-panel-card">
                  <div className="panel-header-row">
                    <h3 className="section-title">
                      <Clock size={18} />
                      <span>Recently Practiced</span>
                    </h3>
                  </div>

                  {recentlyPracticedQuestions.length === 0 ? (
                    <p className="empty-panel-text">
                      You haven&apos;t recorded any practice sessions yet. Start with Aptitude, Reasoning, or DSA to build your track record.
                    </p>
                  ) : (
                    <div className="recent-items-list">
                      {recentlyPracticedQuestions.map((q) => (
                        <div
                          key={q.id}
                          className="recent-item-row"
                          onClick={() => handleOpenQuestion(q.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleOpenQuestion(q.id);
                          }}
                        >
                          <div className="item-meta">
                            <span className={`difficulty-badge ${q.difficulty?.toLowerCase()}`}>
                              {q.difficulty}
                            </span>
                            <span className="item-title">{q.title}</span>
                            <span className="topic-muted">{q.topic_name}</span>
                          </div>
                          <span className="status-chip">{problemStatus[q.id]?.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* VIEW D: AI MOCK INTERVIEW & RESUME QUESTIONS */}
            {activeCategory === 'ai_practice' && (
              <div className="ai-mock-practice-section">
                {/* 1. AI Interactive Practice Scoring */}
                <div className="ai-practice-panel">
                  <div className="panel-title-row">
                    <Sparkles size={20} className="icon-crimson" />
                    <div>
                      <h3>AI Interview Practice &amp; Scoring</h3>
                      <p>
                        Type your spoken or written answer below. Gemini evaluates your response on clarity,
                        STAR methodology, technical accuracy, and areas for improvement.
                      </p>
                    </div>
                  </div>

                  <div className="ai-prompt-box">
                    <label>Interview Question Prompt:</label>
                    <input
                      type="text"
                      className="form-input"
                      value={practiceQuestion}
                      onChange={(e) => setPracticeQuestion(e.target.value)}
                    />
                  </div>

                  <div className="ai-type-select-row">
                    <label>Evaluation Rubric:</label>
                    <div className="rubric-buttons">
                      {['technical', 'behavioral', 'system_design'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`btn btn-xs ${practiceInterviewType === t ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setPracticeInterviewType(t)}
                        >
                          {t.replace('_', ' ').toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ai-answer-input-box">
                    <label>Your Practice Answer:</label>
                    <textarea
                      rows={5}
                      className="form-textarea"
                      placeholder="Use the STAR method: Situation, Task, Action, and Result with quantifiable metrics..."
                      value={practiceAnswer}
                      onChange={(e) => setPracticeAnswer(e.target.value)}
                    />
                  </div>

                  <div className="ai-eval-action">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleEvaluatePracticeAnswer}
                      disabled={evaluatingPractice || !practiceAnswer.trim()}
                    >
                      <Sparkles size={16} />
                      {evaluatingPractice ? 'Evaluating with Gemini AI...' : 'Evaluate Answer'}
                    </button>
                  </div>

                  {practiceError && (
                    <div className="auth-error-banner" role="alert">
                      <AlertCircle size={16} />
                      <span>{practiceError}</span>
                    </div>
                  )}

                  {practiceFeedback && (
                    <div className="ai-feedback-result-card">
                      <div className="feedback-score-row">
                        <div className="score-circle">
                          <span className="score-num">{practiceFeedback.score}</span>
                          <span className="score-max">/100</span>
                        </div>
                        <div className="score-verdict">
                          <h4>Evaluation Score: {practiceFeedback.score}/100</h4>
                          <p>{practiceFeedback.detailed_critique}</p>
                        </div>
                      </div>

                      <div className="feedback-sections-grid">
                        <div className="strengths-box">
                          <h5>Strong Points</h5>
                          <ul>
                            {practiceFeedback.strengths?.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="improvements-box">
                          <h5>Areas for Improvement</h5>
                          <ul>
                            {practiceFeedback.weaknesses?.map((w, i) => (
                              <li key={i}>{w}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {practiceFeedback.suggested_revision && (
                        <div className="ideal-answer-box">
                          <h5>Model Response Revision:</h5>
                          <p>{practiceFeedback.suggested_revision}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Resume-Based Tailored Interview Questions */}
                <div className="resume-questions-panel">
                  <div className="panel-title-row">
                    <FileText size={20} className="icon-crimson" />
                    <div>
                      <h3>Resume-Tailored Interview Questions</h3>
                      <p>
                        Generate 5–7 specific technical and behavioral questions derived directly from your actual saved resume experience.
                      </p>
                    </div>
                  </div>

                  {userResumes.length === 0 ? (
                    <p className="no-resumes-hint">
                      No saved resumes found. Build a resume in the Editor first to unlock tailored questions.
                    </p>
                  ) : (
                    <div className="resume-select-strip">
                      <select
                        className="form-select select-sm"
                        value={selectedResumeId}
                        onChange={(e) => setSelectedResumeId(e.target.value)}
                      >
                        {userResumes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title} ({r.target_job || 'General'})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleGenerateResumeQuestions}
                        disabled={generatingResumeQuestions || !selectedResumeId}
                      >
                        <Sparkles size={14} />
                        {generatingResumeQuestions ? 'Generating Questions...' : 'Generate Questions'}
                      </button>
                    </div>
                  )}

                  {resumeQuestionsError && (
                    <div className="auth-error-banner" role="alert">
                      <AlertCircle size={16} />
                      <span>{resumeQuestionsError}</span>
                    </div>
                  )}

                  {resumeQuestionsResult && (
                    <div className="resume-questions-list">
                      {resumeQuestionsResult.questions?.map((item, idx) => (
                        <div key={idx} className="resume-question-card">
                          <div className="q-category-tag">{item.category}</div>
                          <h4 className="q-text">{item.question}</h4>
                          {item.context_from_resume && (
                            <p className="q-context">
                              <strong>Derived from your resume:</strong> {item.context_from_resume}
                            </p>
                          )}
                          {item.what_interviewer_looks_for && (
                            <p className="q-evaluating">
                              <strong>What the interviewer is evaluating:</strong> {item.what_interviewer_looks_for}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
