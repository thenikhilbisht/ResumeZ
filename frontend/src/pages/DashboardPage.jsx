import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import ConfirmModal from '../components/ConfirmModal';
import {
  Plus,
  Search,
  FileText,
  Copy,
  Edit2,
  Trash2,
  ExternalLink,
  Calendar,
  Briefcase,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  FileCheck2,
  GitBranch,
  Code2,
  ArrowUpRight,
  Wrench,
} from 'lucide-react';

export default function DashboardPage() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('Untitled Resume');
  const [newTargetJob, setNewTargetJob] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [activeResume, setActiveResume] = useState(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [renameLoading, setRenameLoading] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [actionMessage, setActionMessage] = useState(null);

  const navigate = useNavigate();

  const fetchResumes = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);
      setError('');
      const data = await api.resumes.list();
      setResumes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load your resumes. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    api.resumes
      .list()
      .then((data) => {
        if (!ignore) {
          setResumes(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Failed to load your resumes. Please try again.');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const showFeedback = (text, type = 'success') => {
    setActionMessage({ text, type });
    setTimeout(() => setActionMessage(null), 4000);
  };

  // Filter resumes by search query
  const filteredResumes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return resumes;
    return resumes.filter((r) => {
      const titleMatch = r.title?.toLowerCase().includes(query);
      const jobMatch = r.target_job?.toLowerCase().includes(query);
      return titleMatch || jobMatch;
    });
  }, [resumes, searchQuery]);

  // Create Resume handler
  const handleCreateResume = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setCreateLoading(true);
      const created = await api.resumes.create({
        title: newTitle.trim(),
        target_job: newTargetJob.trim() || null,
        resume_data: {},
      });
      setCreateModalOpen(false);
      setNewTitle('Untitled Resume');
      setNewTargetJob('');
      navigate(`/editor/${created.id}`);
    } catch (err) {
      showFeedback(err.message || 'Could not create resume.', 'error');
    } finally {
      setCreateLoading(false);
    }
  };

  // Rename Resume handler
  const openRenameModal = (resume) => {
    setActiveResume(resume);
    setRenameTitle(resume.title);
    setRenameModalOpen(true);
  };

  const handleRenameResume = async (e) => {
    e.preventDefault();
    if (!renameTitle.trim() || !activeResume) return;

    try {
      setRenameLoading(true);
      const updated = await api.resumes.update(activeResume.id, {
        title: renameTitle.trim(),
        target_job: activeResume.target_job,
        resume_data: activeResume.resume_data || {},
      });

      setResumes((prev) =>
        prev.map((r) => (r.id === activeResume.id ? { ...r, title: updated.title } : r))
      );
      setRenameModalOpen(false);
      showFeedback(`Resume renamed to "${updated.title}"`);
    } catch (err) {
      showFeedback(err.message || 'Failed to rename resume.', 'error');
    } finally {
      setRenameLoading(false);
    }
  };

  // Duplicate Resume handler
  const handleDuplicateResume = async (resume) => {
    try {
      const duplicated = await api.resumes.duplicate(resume.id);
      setResumes((prev) => [duplicated, ...prev]);
      showFeedback(`Created copy "${duplicated.title}"`);
    } catch (err) {
      showFeedback(err.message || 'Failed to duplicate resume.', 'error');
    }
  };

  // Delete Resume handler
  const openDeleteModal = (resume) => {
    setActiveResume(resume);
    setDeleteModalOpen(true);
  };

  const handleDeleteResume = async () => {
    if (!activeResume) return;

    try {
      setDeleteLoading(true);
      await api.resumes.delete(activeResume.id);
      setResumes((prev) => prev.filter((r) => r.id !== activeResume.id));
      setDeleteModalOpen(false);
      showFeedback('Resume successfully deleted.');
    } catch (err) {
      showFeedback(err.message || 'Failed to delete resume.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-container" style={{ marginTop: '32px' }}>
        {/* Header Action Bar */}
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Career Overview &amp; Resumes</h1>
            <p className="dashboard-subtitle">
              Manage verified resumes, track application assets, and access career intelligence
            </p>
          </div>
          <div className="dashboard-header-actions" style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/tools')}
            >
              <Wrench size={16} />
              <span>Tools Hub</span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/ats-analyzer')}
            >
              <FileCheck2 size={16} />
              <span>ATS Scanner</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCreateModalOpen(true)}
            >
              <Plus size={18} />
              <span>Create Resume</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Banner */}
        {actionMessage && (
          <div className="toast-banner" role="status">
            {actionMessage.type === 'error' ? (
              <AlertCircle size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
            <span>{actionMessage.text}</span>
          </div>
        )}

        {/* Career Overview Quick Stats Grid */}
        <div className="dashboard-stats-strip">
          <div className="stat-overview-card active-stat">
            <div className="stat-card-icon red">
              <FileText size={20} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">Active Resumes</span>
              <span className="stat-card-value">{resumes.length}</span>
              <span className="stat-card-hint">
                {resumes.length === 1 ? '1 profile ready' : `${resumes.length} profiles ready`}
              </span>
            </div>
          </div>

          <div
            className="stat-overview-card clickable"
            onClick={() => navigate('/ats-analyzer')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/ats-analyzer');
            }}
            aria-label="Open ATS Scanner"
          >
            <div className="stat-card-icon red">
              <FileCheck2 size={20} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">ATS Analyzer</span>
              <span className="stat-card-value">Audit</span>
              <span className="stat-card-hint">Check match score &amp; keywords</span>
            </div>
            <ArrowUpRight size={16} className="stat-card-arrow" />
          </div>

          <div
            className="stat-overview-card clickable"
            onClick={() => navigate('/github-analyzer')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/github-analyzer');
            }}
            aria-label="Open GitHub Portfolio Analyzer"
          >
            <div className="stat-card-icon red">
              <GitBranch size={20} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">GitHub Portfolio</span>
              <span className="stat-card-value">Analyze</span>
              <span className="stat-card-hint">Repo activity &amp; project gaps</span>
            </div>
            <ArrowUpRight size={16} className="stat-card-arrow" />
          </div>

          <div
            className="stat-overview-card clickable"
            onClick={() => navigate('/interview-prep')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/interview-prep');
            }}
            aria-label="Open Interview Preparation"
          >
            <div className="stat-card-icon red">
              <Code2 size={20} />
            </div>
            <div className="stat-card-info">
              <span className="stat-card-label">Interview Prep</span>
              <span className="stat-card-value">DSA Plan</span>
              <span className="stat-card-hint">Topic roadmaps &amp; problem bank</span>
            </div>
            <ArrowUpRight size={16} className="stat-card-arrow" />
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="dashboard-search-bar">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search by title or target job..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search resumes"
            />
          </div>
          <div className="resume-count-badge">
            {filteredResumes.length} {filteredResumes.length === 1 ? 'Resume' : 'Resumes'}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="dashboard-loading-state">
            <div className="spinner" />
            <p>Loading your resumes...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="dashboard-error-state">
            <AlertCircle size={32} />
            <h3>Unable to load resumes</h3>
            <p>{error}</p>
            <button type="button" className="btn btn-secondary" onClick={() => fetchResumes(true)}>
              <RefreshCw size={15} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && resumes.length === 0 && (
          <div className="dashboard-empty-state">
            <div className="empty-state-icon">
              <FileText size={32} />
            </div>
            <h3>No resumes found</h3>
            <p>You haven't built any resumes yet. Start creating your first professional profile.</p>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => setCreateModalOpen(true)}
            >
              <Plus size={18} />
              <span>Create Your First Resume</span>
            </button>
          </div>
        )}

        {/* Search Empty State */}
        {!loading && !error && resumes.length > 0 && filteredResumes.length === 0 && (
          <div className="dashboard-no-results">
            <p>No resumes match "{searchQuery}".</p>
            <button type="button" className="btn btn-ghost" onClick={() => setSearchQuery('')}>
              Clear search filter
            </button>
          </div>
        )}

        {/* Resumes Grid */}
        {!loading && !error && filteredResumes.length > 0 && (
          <div className="resumes-grid">
            {filteredResumes.map((resume) => (
              <article key={resume.id} className="resume-card">
                <div
                  className="resume-card-body"
                  onClick={() => navigate(`/editor/${resume.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') navigate(`/editor/${resume.id}`);
                  }}
                  aria-label={`Open resume: ${resume.title}`}
                >
                  <div className="resume-card-icon">
                    <FileText size={20} />
                  </div>
                  <h3 className="resume-card-title">{resume.title}</h3>
                  {resume.target_job && (
                    <div className="resume-card-target-job">
                      <Briefcase size={13} />
                      <span>{resume.target_job}</span>
                    </div>
                  )}

                  <div className="resume-card-meta">
                    <span title="Last updated">
                      <Calendar size={13} />
                      {formatDate(resume.updated_at || resume.created_at)}
                    </span>
                  </div>
                </div>

                <div className="resume-card-footer">
                  <button
                    type="button"
                    className="card-action-btn primary"
                    onClick={() => navigate(`/editor/${resume.id}`)}
                    title="Open Editor"
                  >
                    <span>Open</span>
                    <ExternalLink size={13} />
                  </button>
                  <div className="card-action-group">
                    <button
                      type="button"
                      className="card-action-btn"
                      onClick={() => navigate(`/ats-analyzer?resumeId=${resume.id}`)}
                      title="Analyze ATS Score"
                    >
                      <FileCheck2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="card-action-btn"
                      onClick={() => openRenameModal(resume)}
                      title="Rename Resume"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="card-action-btn"
                      onClick={() => handleDuplicateResume(resume)}
                      title="Duplicate Resume"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      className="card-action-btn danger"
                      onClick={() => openDeleteModal(resume)}
                      title="Delete Resume"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Create Resume Modal */}
        {createModalOpen && (
          <div className="modal-backdrop" onClick={() => setCreateModalOpen(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Create New Resume</h3>
              </div>
              <form onSubmit={handleCreateResume}>
                <div className="modal-body">
                  <div className="form-group">
                    <label htmlFor="create-title">Resume Title</label>
                    <input
                      id="create-title"
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Senior Software Engineer 2026"
                      required
                      autoFocus
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="create-target">Target Job / Industry (Optional)</label>
                    <input
                      id="create-target"
                      type="text"
                      value={newTargetJob}
                      onChange={(e) => setNewTargetJob(e.target.value)}
                      placeholder="e.g. Full Stack Developer, Product Manager"
                    />
                  </div>
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setCreateModalOpen(false)}
                    disabled={createLoading}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={createLoading}>
                    {createLoading ? 'Creating...' : 'Create & Open Editor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Rename Resume Modal */}
        {renameModalOpen && (
          <div className="modal-backdrop" onClick={() => setRenameModalOpen(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Rename Resume</h3>
              </div>
              <form onSubmit={handleRenameResume}>
                <div className="modal-body">
                  <div className="form-group">
                    <label htmlFor="rename-title">New Title</label>
                    <input
                      id="rename-title"
                      type="text"
                      value={renameTitle}
                      onChange={(e) => setRenameTitle(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setRenameModalOpen(false)}
                    disabled={renameLoading}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={renameLoading}>
                    {renameLoading ? 'Saving...' : 'Save Title'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={deleteModalOpen}
          title="Delete Resume"
          message={`Are you sure you want to permanently delete "${activeResume?.title}"? This action cannot be undone.`}
          confirmText="Delete Resume"
          cancelText="Keep Resume"
          isDestructive={true}
          onConfirm={handleDeleteResume}
          onCancel={() => setDeleteModalOpen(false)}
          loading={deleteLoading}
        />
      </div>
    </div>
  );
}
