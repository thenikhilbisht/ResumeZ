import { useState, useEffect, useCallback, useTransition } from 'react';
import { useAdminAuth } from './AdminAuthContext';
import { adminApi } from './adminApi';
import {
  Users,
  FileText,
  UserPlus,
  Server,
  Database,
  Search,
  RefreshCw,
  LogOut,
  Shield,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Activity,
  Cpu,
  Clock,
  Sparkles,
  GitBranch,
} from 'lucide-react';
import './admin.css';

export default function AdminDashboardPage() {
  const { adminUser, logout } = useAdminAuth();

  // Tab State
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'system' | 'ai'

  // Overview Stats State
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  // AI Keys & Provider State
  const [aiData, setAiData] = useState(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiError, setAiError] = useState('');
  const [newKeyInput, setNewKeyInput] = useState('');
  const [newKeyActive, setNewKeyActive] = useState(false);
  const [addKeyLoading, setAddKeyLoading] = useState(false);
  const [addKeySuccess, setAddKeySuccess] = useState('');
  const [exhaustedLoading, setExhaustedLoading] = useState({});
  const [exhaustedResults, setExhaustedResults] = useState({});
  const [providerChanging, setProviderChanging] = useState(false);

  // User Management State
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');

  // System Status State
  const [systemStatus, setSystemStatus] = useState(null);
  const [systemLoading, setSystemLoading] = useState(true);
  const [systemError, setSystemError] = useState('');

  // Global Refresh State
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [, startTransition] = useTransition();

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load Overview Stats
  const fetchOverviewStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await adminApi.dashboard.getOverviewStats();
      setStats(data);
    } catch (err) {
      setStatsError(err.message || 'Failed to load system statistics.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Load Users List
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const data = await adminApi.users.list({
        page,
        pageSize,
        search: debouncedSearch,
      });
      setUsers(data.items || []);
      setTotalUsers(data.total || 0);
      setTotalPages(data.total_pages || 1);
    } catch (err) {
      setUsersError(err.message || 'Failed to fetch user directory.');
    } finally {
      setUsersLoading(false);
    }
  }, [page, pageSize, debouncedSearch]);

  // Load System Status
  const fetchSystemStatus = useCallback(async () => {
    setSystemLoading(true);
    setSystemError('');
    try {
      const data = await adminApi.dashboard.getSystemStatus();
      setSystemStatus(data);
    } catch (err) {
      setSystemError(err.message || 'Failed to fetch system diagnostic status.');
    } finally {
      setSystemLoading(false);
    }
  }, []);

  // Load AI Keys & Provider Settings
  const fetchAiData = useCallback(async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const data = await adminApi.ai.getKeys();
      setAiData(data);
    } catch (err) {
      setAiError(err.message || 'Failed to fetch AI provider keys.');
    } finally {
      setAiLoading(false);
    }
  }, []);

  const handleAddKey = async (e) => {
    e.preventDefault();
    if (!newKeyInput.trim()) return;
    setAddKeyLoading(true);
    setAddKeySuccess('');
    setAiError('');
    try {
      const updated = await adminApi.ai.addKey(newKeyInput.trim(), newKeyActive);
      setAiData(updated);
      setNewKeyInput('');
      setNewKeyActive(false);
      setAddKeySuccess('Agent Router key successfully verified and added to rotation pool.');
      setTimeout(() => setAddKeySuccess(''), 4000);
    } catch (err) {
      setAiError(err.message || 'Failed to add key. Verification rejected.');
    } finally {
      setAddKeyLoading(false);
    }
  };

  const handleSetActiveKey = async (index) => {
    try {
      const updated = await adminApi.ai.setActiveKey(index);
      setAiData(updated);
    } catch (err) {
      setAiError(err.message || 'Failed to switch active key.');
    }
  };

  const handleSetProvider = async (provider) => {
    setProviderChanging(true);
    try {
      await adminApi.ai.setProvider(provider);
      await fetchAiData();
    } catch (err) {
      setAiError(err.message || 'Failed to switch provider.');
    } finally {
      setProviderChanging(false);
    }
  };

  const handleCheckExhausted = async (index) => {
    setExhaustedLoading((prev) => ({ ...prev, [index]: true }));
    try {
      const res = await adminApi.ai.checkExhausted(index);
      setExhaustedResults((prev) => ({ ...prev, [index]: res }));
    } catch (err) {
      setExhaustedResults((prev) => ({
        ...prev,
        [index]: { valid: false, exhausted: true, message: err.message || 'Check failed' },
      }));
    } finally {
      setExhaustedLoading((prev) => ({ ...prev, [index]: false }));
    }
  };

  // Initial Fetch & pagination/search updates
  useEffect(() => {
    let ignore = false;
    const loadInitialData = async () => {
      try {
        const [statsRes, usersRes, sysRes, aiRes] = await Promise.allSettled([
          adminApi.dashboard.getOverviewStats(),
          adminApi.users.list({ page, pageSize, search: debouncedSearch }),
          adminApi.dashboard.getSystemStatus(),
          adminApi.ai.getKeys(),
        ]);

        if (ignore) return;

        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value);
          setStatsError('');
        } else {
          setStatsError(statsRes.reason?.message || 'Failed to load system statistics.');
        }
        setStatsLoading(false);

        if (usersRes.status === 'fulfilled') {
          setUsers(usersRes.value.items || []);
          setTotalUsers(usersRes.value.total || 0);
          setTotalPages(usersRes.value.total_pages || 1);
          setUsersError('');
        } else {
          setUsersError(usersRes.reason?.message || 'Failed to fetch user directory.');
        }
        setUsersLoading(false);

        if (sysRes.status === 'fulfilled') {
          setSystemStatus(sysRes.value);
          setSystemError('');
        } else {
          setSystemError(sysRes.reason?.message || 'Failed to fetch system diagnostic status.');
        }
        setSystemLoading(false);

        if (aiRes.status === 'fulfilled') {
          setAiData(aiRes.value);
          setAiError('');
        }
        setAiLoading(false);
      } catch {
        if (!ignore) {
          setStatsLoading(false);
          setUsersLoading(false);
          setSystemLoading(false);
          setAiLoading(false);
        }
      }
    };

    loadInitialData();
    return () => {
      ignore = true;
    };
  }, [page, pageSize, debouncedSearch]);

  useEffect(() => {
    if (activeTab === 'ai') {
      fetchAiData();
    }
  }, [activeTab, fetchAiData]);

  // Combined Refresh Action
  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    startTransition(async () => {
      await Promise.allSettled([
        fetchOverviewStats(),
        fetchUsers(),
        fetchSystemStatus(),
        fetchAiData(),
      ]);
      setIsRefreshing(false);
    });
  };

  const formatUptime = (seconds) => {
    if (!seconds && seconds !== 0) return 'N/A';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  };

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="admin-portal admin-dashboard-root">
      {/* Top Admin Navigation Bar */}
      <header className="admin-navbar">
        <div className="admin-nav-left">
          <div className="admin-brand">
            <div className="admin-logo-icon">
              <Shield size={18} />
            </div>
            <div className="admin-brand-text">
              <span className="brand-title">
                ResumeZ <span className="accent">AI</span>
              </span>
              <span className="brand-badge">ADMIN CONSOLE</span>
            </div>
          </div>

          <div className="admin-live-status-pill">
            <span
              className={`status-dot ${
                stats?.database_connected ? 'healthy' : 'degraded'
              }`}
            />
            <span className="status-label">
              {stats?.database_connected
                ? `DB Online (${stats?.database_latency_ms ?? 0}ms)`
                : 'DB Offline'}
            </span>
          </div>
        </div>

        <div className="admin-nav-right">
          <button
            onClick={handleRefreshAll}
            className={`admin-icon-btn ${isRefreshing ? 'spinning' : ''}`}
            title="Refresh All Data"
            aria-label="Refresh All Data"
            disabled={isRefreshing}
          >
            <RefreshCw size={15} />
            <span className="btn-label">Refresh</span>
          </button>

          <div className="admin-user-badge" title="Authenticated Administrator">
            <span className="admin-user-avatar">
              {adminUser?.email?.[0]?.toUpperCase() || 'A'}
            </span>
            <span className="admin-user-email">{adminUser?.email}</span>
          </div>

          <button
            onClick={logout}
            className="admin-logout-btn"
            title="Secure Logout"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Admin Content Container */}
      <main className="admin-main-container">
        {/* Navigation Tabs */}
        <div className="admin-tabs-bar">
          <button
            className={`admin-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={16} />
            <span>Overview & Metrics</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>User Management</span>
            <span className="tab-counter-badge">{totalUsers}</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'system' ? 'active' : ''}`}
            onClick={() => setActiveTab('system')}
          >
            <Cpu size={16} />
            <span>System Diagnostics</span>
          </button>
          <button
            className={`admin-tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
            onClick={() => setActiveTab('ai')}
          >
            <Sparkles size={16} />
            <span>AI Providers & Keys</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: OVERVIEW METRICS                                   */}
        {/* ======================================================== */}
        {activeTab === 'overview' && (
          <section className="admin-section fade-in">
            <div className="section-header">
              <div>
                <h2 className="section-title">Platform Overview</h2>
                <p className="section-description">
                  Real-time metrics queried directly from the production database.
                </p>
              </div>
            </div>

            {statsError ? (
              <div className="admin-error-box">
                <AlertTriangle size={20} />
                <p>{statsError}</p>
                <button onClick={fetchOverviewStats} className="admin-retry-btn">
                  Retry Query
                </button>
              </div>
            ) : (
              <div className="admin-kpi-grid">
                {/* Metric 1: Total Users */}
                <div className="admin-kpi-card">
                  <div className="kpi-icon-wrapper red">
                    <Users size={22} />
                  </div>
                  <div className="kpi-content">
                    <span className="kpi-label">Total Registered Users</span>
                    <div className="kpi-value-row">
                      <span className="kpi-value">
                        {statsLoading ? '—' : stats?.total_users ?? 0}
                      </span>
                    </div>
                    <span className="kpi-subtext">Active accounts in PostgreSQL</span>
                  </div>
                </div>

                {/* Metric 2: Total Resumes */}
                <div className="admin-kpi-card">
                  <div className="kpi-icon-wrapper amber">
                    <FileText size={22} />
                  </div>
                  <div className="kpi-content">
                    <span className="kpi-label">Total Resumes Created</span>
                    <div className="kpi-value-row">
                      <span className="kpi-value">
                        {statsLoading ? '—' : stats?.total_resumes ?? 0}
                      </span>
                    </div>
                    <span className="kpi-subtext">
                      {stats && stats.total_users > 0
                        ? `~${(stats.total_resumes / stats.total_users).toFixed(1)} resumes/user avg`
                        : 'Stored resume documents'}
                    </span>
                  </div>
                </div>

                {/* Metric 3: Recent Registrations */}
                <div className="admin-kpi-card">
                  <div className="kpi-icon-wrapper green">
                    <UserPlus size={22} />
                  </div>
                  <div className="kpi-content">
                    <span className="kpi-label">Recent Sign-Ups</span>
                    <div className="kpi-value-row">
                      <span className="kpi-value">
                        {statsLoading ? '—' : stats?.recent_registrations_7d ?? 0}
                      </span>
                      <span className="kpi-badge">Past 7 Days</span>
                    </div>
                    <span className="kpi-subtext">
                      {statsLoading
                        ? 'Loading...'
                        : `${stats?.recent_registrations_30d ?? 0} registrations in past 30 days`}
                    </span>
                  </div>
                </div>

                {/* Metric 4: Backend Service Health */}
                <div className="admin-kpi-card">
                  <div className="kpi-icon-wrapper blue">
                    <Server size={22} />
                  </div>
                  <div className="kpi-content">
                    <span className="kpi-label">Backend API Health</span>
                    <div className="kpi-value-row">
                      <span className="kpi-value status-text">
                        {statsLoading
                          ? 'Checking...'
                          : stats?.backend_health?.status?.toUpperCase() || 'UNKNOWN'}
                      </span>
                      <span className="kpi-badge">
                        v{stats?.backend_health?.version || '1.0.0'}
                      </span>
                    </div>
                    <span className="kpi-subtext">
                      Uptime: {formatUptime(stats?.backend_health?.uptime_seconds)}
                    </span>
                  </div>
                </div>

                {/* Metric 5: Database Connection */}
                <div className="admin-kpi-card">
                  <div className="kpi-icon-wrapper purple">
                    <Database size={22} />
                  </div>
                  <div className="kpi-content">
                    <span className="kpi-label">Database Connectivity</span>
                    <div className="kpi-value-row">
                      <span className="kpi-value status-text">
                        {statsLoading
                          ? 'Verifying...'
                          : stats?.database_connected
                          ? 'CONNECTED'
                          : 'OFFLINE'}
                      </span>
                      {stats?.database_latency_ms !== null && (
                        <span className="kpi-badge green">
                          {stats?.database_latency_ms} ms
                        </span>
                      )}
                    </div>
                    <span className="kpi-subtext">Supabase / AWS AP-South-1</span>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ======================================================== */}
        {/* TAB 2: USER MANAGEMENT                                    */}
        {/* ======================================================== */}
        {activeTab === 'users' && (
          <section className="admin-section fade-in">
            <div className="section-header">
              <div>
                <h2 className="section-title">User Directory</h2>
                <p className="section-description">
                  Paginated user accounts with real database resume metrics.
                </p>
              </div>

              {/* Search Bar */}
              <div className="admin-search-wrapper">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search by email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="admin-search-input"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="clear-search-btn"
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {usersError ? (
              <div className="admin-error-box">
                <AlertTriangle size={20} />
                <p>{usersError}</p>
                <button onClick={fetchUsers} className="admin-retry-btn">
                  Retry Loading Users
                </button>
              </div>
            ) : (
              <div className="admin-table-card">
                <div className="table-responsive">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th style={{ width: '80px' }}>User ID</th>
                        <th>Email Address</th>
                        <th style={{ width: '130px' }}>Account Status</th>
                        <th style={{ width: '200px' }}>Registration Date</th>
                        <th style={{ width: '140px' }} className="text-right">
                          Resumes
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersLoading ? (
                        <tr>
                          <td colSpan={5} className="table-message-cell">
                            <div className="table-loading-spinner">
                              <RefreshCw size={20} className="spinning" />
                              <span>Querying user records from database...</span>
                            </div>
                          </td>
                        </tr>
                      ) : users.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="table-message-cell">
                            <div className="empty-state">
                              <Users size={32} className="empty-icon" />
                              <p className="empty-title">No user records found</p>
                              <p className="empty-subtitle">
                                {debouncedSearch
                                  ? `No accounts matching "${debouncedSearch}"`
                                  : 'No registered users present in the database.'}
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => (
                          <tr key={u.id} className="admin-table-row">
                            <td className="user-id-cell">
                              <span className="id-chip">#{u.id}</span>
                            </td>
                            <td className="user-email-cell">
                              <span className="email-text">{u.email}</span>
                            </td>
                            <td>
                              <span
                                className={`user-status-pill ${
                                  u.is_active ? 'active' : 'inactive'
                                }`}
                              >
                                {u.is_active ? (
                                  <>
                                    <CheckCircle2 size={12} />
                                    <span>Active</span>
                                  </>
                                ) : (
                                  <>
                                    <XCircle size={12} />
                                    <span>Suspended</span>
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="user-date-cell">
                              <Clock size={13} className="date-icon" />
                              <span>{formatDate(u.created_at)}</span>
                            </td>
                            <td className="text-right">
                              <span className="resumes-counter-badge">
                                {u.resumes_count}{' '}
                                {u.resumes_count === 1 ? 'resume' : 'resumes'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="admin-pagination-bar">
                  <div className="pagination-info">
                    Showing{' '}
                    <strong>
                      {totalUsers === 0 ? 0 : (page - 1) * pageSize + 1}
                    </strong>{' '}
                    to{' '}
                    <strong>{Math.min(page * pageSize, totalUsers)}</strong> of{' '}
                    <strong>{totalUsers}</strong> registered users
                  </div>

                  <div className="pagination-controls">
                    <div className="page-size-selector">
                      <label htmlFor="admin-page-size">Rows:</label>
                      <select
                        id="admin-page-size"
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value));
                          setPage(1);
                        }}
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>

                    <div className="pagination-nav-buttons">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page <= 1 || usersLoading}
                        className="admin-page-btn"
                        aria-label="Previous Page"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className="current-page-display">
                        Page {page} of {totalPages}
                      </span>
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages || usersLoading}
                        className="admin-page-btn"
                        aria-label="Next Page"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ======================================================== */}
        {/* TAB 3: SYSTEM DIAGNOSTICS                                 */}
        {/* ======================================================== */}
        {activeTab === 'system' && (
          <section className="admin-section fade-in">
            <div className="section-header">
              <div>
                <h2 className="section-title">System Diagnostics</h2>
                <p className="section-description">
                  Real-time health telemetry across backend infrastructure and integrated APIs.
                </p>
              </div>

              <button
                onClick={fetchSystemStatus}
                className="admin-secondary-btn"
                disabled={systemLoading}
              >
                <RefreshCw size={14} className={systemLoading ? 'spinning' : ''} />
                <span>Run Diagnostic Check</span>
              </button>
            </div>

            {systemError ? (
              <div className="admin-error-box">
                <AlertTriangle size={20} />
                <p>{systemError}</p>
                <button onClick={fetchSystemStatus} className="admin-retry-btn">
                  Retry Diagnostic Check
                </button>
              </div>
            ) : (
              <div className="diagnostics-grid">
                {/* Diagnostic 1: Database Engine */}
                <div className="diagnostic-card">
                  <div className="card-top">
                    <Database size={20} className="card-icon" />
                    <span
                      className={`status-indicator ${
                        systemStatus?.database_connected ? 'online' : 'offline'
                      }`}
                    >
                      {systemStatus?.database_connected ? 'ONLINE' : 'UNREACHABLE'}
                    </span>
                  </div>
                  <h3 className="card-title">Primary Database (PostgreSQL)</h3>
                  <div className="card-specs">
                    <div className="spec-row">
                      <span className="spec-key">Dialect / Driver</span>
                      <span className="spec-val">
                        {systemStatus?.database_dialect?.toUpperCase() || 'PG8000'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Roundtrip Latency</span>
                      <span className="spec-val">
                        {systemStatus?.database_latency_ms !== null
                          ? `${systemStatus?.database_latency_ms} ms`
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Pool Connectivity</span>
                      <span className="spec-val">
                        {systemStatus?.database_connected ? 'Active (Healthy)' : 'Failed'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Diagnostic 2: FastAPI Backend Engine */}
                <div className="diagnostic-card">
                  <div className="card-top">
                    <Server size={20} className="card-icon" />
                    <span className="status-indicator online">OPERATIONAL</span>
                  </div>
                  <h3 className="card-title">FastAPI Application Server</h3>
                  <div className="card-specs">
                    <div className="spec-row">
                      <span className="spec-key">Service</span>
                      <span className="spec-val">
                        {systemStatus?.backend_service || 'ResumeZ AI API'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">App Version</span>
                      <span className="spec-val">
                        v{systemStatus?.backend_version || '1.0.0'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Environment</span>
                      <span className="spec-val">
                        {systemStatus?.environment || 'development'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Process Uptime</span>
                      <span className="spec-val">
                        {formatUptime(systemStatus?.uptime_seconds)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Diagnostic 3: Gemini AI Integration */}
                <div className="diagnostic-card">
                  <div className="card-top">
                    <Sparkles size={20} className="card-icon" />
                    <span
                      className={`status-indicator ${
                        systemStatus?.gemini_configured ? 'online' : 'warning'
                      }`}
                    >
                      {systemStatus?.gemini_configured ? 'CONFIGURED' : 'NOT SET'}
                    </span>
                  </div>
                  <h3 className="card-title">Google Gemini AI Engine</h3>
                  <div className="card-specs">
                    <div className="spec-row">
                      <span className="spec-key">API Key Provisioned</span>
                      <span className="spec-val">
                        {systemStatus?.gemini_configured ? 'Yes (Protected)' : 'Missing'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Model Target</span>
                      <span className="spec-val">gemini-3.5-flash</span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">ATS Analysis Engine</span>
                      <span className="spec-val">Available</span>
                    </div>
                  </div>
                </div>

                {/* Diagnostic 4: GitHub API Integration */}
                <div className="diagnostic-card">
                  <div className="card-top">
                    <GitBranch size={20} className="card-icon" />
                    <span
                      className={`status-indicator ${
                        systemStatus?.github_configured ? 'online' : 'warning'
                      }`}
                    >
                      {systemStatus?.github_configured ? 'CONFIGURED' : 'PUBLIC ONLY'}
                    </span>
                  </div>
                  <h3 className="card-title">GitHub Portfolio Analyzer</h3>
                  <div className="card-specs">
                    <div className="spec-row">
                      <span className="spec-key">GitHub Token</span>
                      <span className="spec-val">
                        {systemStatus?.github_configured
                          ? 'Personal Access Token Active'
                          : 'Standard Rate-Limit Mode (60 req/hr)'}
                      </span>
                    </div>
                    <div className="spec-row">
                      <span className="spec-key">Rate Limit Shield</span>
                      <span className="spec-val">In-memory Cache (15m TTL)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ======================================================== */}
        {/* TAB 4: AI PROVIDERS & MULTI-KEY MANAGEMENT              */}
        {/* ======================================================== */}
        {activeTab === 'ai' && (
          <section className="admin-section fade-in">
            <div className="section-header">
              <div>
                <h2 className="section-title">AI Providers & Key Management</h2>
                <p className="section-description">
                  Configure primary and fallback AI engines, monitor multi-key quota usage, and test for exhaustion.
                </p>
              </div>

              <button
                onClick={fetchAiData}
                className="admin-secondary-btn"
                disabled={aiLoading}
              >
                <RefreshCw size={14} className={aiLoading ? 'spinning' : ''} />
                <span>Refresh AI Status</span>
              </button>
            </div>

            {aiError && (
              <div className="admin-error-box" style={{ marginBottom: 20 }}>
                <AlertTriangle size={20} />
                <p>{aiError}</p>
              </div>
            )}

            {addKeySuccess && (
              <div className="admin-success-box" style={{ marginBottom: 20 }}>
                <CheckCircle2 size={20} />
                <p>{addKeySuccess}</p>
              </div>
            )}

            {/* Provider Selection Card */}
            <div className="diagnostic-card" style={{ marginBottom: 24 }}>
              <div className="card-top">
                <Sparkles size={20} className="card-icon" />
                <span className="status-indicator online">
                  ROUTING MODE: {aiData?.active_provider?.toUpperCase() || 'AUTO'}
                </span>
              </div>
              <h3 className="card-title">Routing Strategy & Fallback Engine</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', marginBottom: 16 }}>
                In <strong>Auto</strong> mode, ResumeZ AI uses Gemini 3.8 Flash as primary provider and automatically delegates to Agent Router (DeepSeek V4 Flash) if Gemini experiences quota exhaustion or demand spikes.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`admin-page-btn ${aiData?.active_provider === 'auto' ? 'active' : ''}`}
                  onClick={() => handleSetProvider('auto')}
                  disabled={providerChanging}
                  style={{ padding: '8px 16px', height: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <RefreshCw size={14} />
                  <span>Auto (Gemini + Agent Router Fallback)</span>
                </button>
                <button
                  type="button"
                  className={`admin-page-btn ${aiData?.active_provider === 'gemini' ? 'active' : ''}`}
                  onClick={() => handleSetProvider('gemini')}
                  disabled={providerChanging}
                  style={{ padding: '8px 16px', height: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Sparkles size={14} />
                  <span>Gemini Primary Only</span>
                </button>
                <button
                  type="button"
                  className={`admin-page-btn ${aiData?.active_provider === 'agent_router' ? 'active' : ''}`}
                  onClick={() => handleSetProvider('agent_router')}
                  disabled={providerChanging}
                  style={{ padding: '8px 16px', height: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Server size={14} />
                  <span>Agent Router Only</span>
                </button>
              </div>
            </div>

            {/* Multi-Key Management Card */}
            <div className="diagnostic-card" style={{ marginBottom: 24 }}>
              <div className="card-top">
                <Shield size={20} className="card-icon" />
                <span className="status-indicator online">
                  {aiData?.total_keys || 0} KEYS PROVISIONED
                </span>
              </div>
              <h3 className="card-title">Agent Router API Keys (Multi-Key Pool)</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--admin-text-secondary)', marginBottom: 16 }}>
                Target Model: <code style={{ color: 'var(--admin-accent)' }}>{aiData?.model || 'deepseek-v4-flash'}</code> | Gateway: <code>{aiData?.base_url || 'https://agentrouter.org/v1'}</code>
              </p>

              {/* Keys Table */}
              <div className="admin-table-container" style={{ border: '1px solid var(--admin-border)', borderRadius: 10, overflow: 'hidden' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Masked API Key</th>
                      <th>Rotation Status</th>
                      <th>Live Exhaustion Diagnostic</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aiData?.keys && aiData.keys.length > 0 ? (
                      aiData.keys.map((k) => {
                        const checkResult = exhaustedResults[k.index];
                        const checking = exhaustedLoading[k.index];
                        return (
                          <tr key={k.index}>
                            <td>{k.index + 1}</td>
                            <td>
                              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{k.masked_key}</span>
                            </td>
                            <td>
                              {k.is_active ? (
                                <span className="status-indicator online">ACTIVE PRIMARY</span>
                              ) : (
                                <span className="status-indicator warning">STANDBY / BACKUP</span>
                              )}
                            </td>
                            <td>
                              {checking ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                                  <RefreshCw size={12} className="spinning" /> Probing balance...
                                </span>
                              ) : checkResult ? (
                                <div>
                                  <span
                                    className={`status-indicator ${
                                      checkResult.exhausted
                                        ? 'offline'
                                        : checkResult.valid
                                        ? 'online'
                                        : 'warning'
                                    }`}
                                    style={{ display: 'inline-block', marginBottom: 4 }}
                                  >
                                    {checkResult.exhausted
                                      ? 'EXHAUSTED / NO BALANCE'
                                      : checkResult.valid
                                      ? `ACTIVE (${checkResult.latency_ms ?? 0}ms)`
                                      : 'INVALID KEY'}
                                  </span>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                                    {checkResult.message}
                                  </div>
                                </div>
                              ) : (
                                <span style={{ fontSize: '0.8rem', color: 'var(--admin-text-muted)' }}>
                                  Not checked yet
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: 8 }}>
                                <button
                                  type="button"
                                  className="admin-secondary-btn"
                                  onClick={() => handleCheckExhausted(k.index)}
                                  disabled={checking}
                                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                >
                                  <RefreshCw size={12} className={checking ? 'spinning' : ''} />
                                  <span>Check Exhausted</span>
                                </button>
                                {!k.is_active && (
                                  <button
                                    type="button"
                                    className="admin-secondary-btn"
                                    onClick={() => handleSetActiveKey(k.index)}
                                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                  >
                                    <span>Make Active</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: 'var(--admin-text-muted)' }}>
                          No Agent Router keys provisioned yet. Add a key below.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add Key Form */}
              <form onSubmit={handleAddKey} style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--admin-border)' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 12, color: 'var(--admin-text-primary)' }}>
                  Add / Register New Agent Router Key
                </h4>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="password"
                    placeholder="Enter sk-AgentRouter key..."
                    value={newKeyInput}
                    onChange={(e) => setNewKeyInput(e.target.value)}
                    className="admin-search-input"
                    style={{ flex: 1, minWidth: 260 }}
                    required
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--admin-text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newKeyActive}
                      onChange={(e) => setNewKeyActive(e.target.checked)}
                    />
                    <span>Set as Active Key</span>
                  </label>
                  <button
                    type="submit"
                    className="admin-primary-btn"
                    disabled={addKeyLoading || !newKeyInput.trim()}
                    style={{ padding: '10px 18px' }}
                  >
                    {addKeyLoading ? (
                      <>
                        <RefreshCw size={14} className="spinning" />
                        <span>Verifying Key...</span>
                      </>
                    ) : (
                      <>
                        <Shield size={14} />
                        <span>Validate & Add Key</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
