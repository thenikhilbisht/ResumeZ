import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import SettingsPage from './pages/SettingsPage';
import ResumeEditorPage from './pages/ResumeEditorPage';
import BuilderLauncher from './pages/BuilderLauncher';
import AtsAnalyzerPage from './pages/AtsAnalyzerPage';
import GitHubAnalyzerPage from './pages/GitHubAnalyzerPage';
import InterviewPrepPage from './pages/InterviewPrepPage';
import JobMatcherPage from './pages/JobMatcherPage';
import CareerRoadmapPage from './pages/CareerRoadmapPage';
import ToolsHubPage from './pages/ToolsHubPage';
import AiWritingToolsPage from './pages/AiWritingToolsPage';
import TemplateGalleryPage from './pages/TemplateGalleryPage';
import UtilitiesHubPage from './pages/UtilitiesHubPage';
import PublicResumePage from './pages/PublicResumePage';
import NotFoundPage from './pages/NotFoundPage';

import { lazy, Suspense } from 'react';
import { AdminAuthProvider } from './admin/AdminAuthContext';
import AdminProtectedRoute from './admin/AdminProtectedRoute';

const AdminLoginPage = lazy(() => import('./admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./admin/AdminDashboardPage'));

import './App.css';

export default function App() {
  const location = useLocation();

  useEffect(() => {
    try {
      // Enforce dark-mode only across the entire application and clear legacy settings
      localStorage.setItem('resumez_theme', 'dark');
    } catch {
      // Ignore local storage errors
    }
  }, []);

  // Determine page type for layout isolation
  const isAdminPage = location.pathname.startsWith('/admin');
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isEditorPage = location.pathname.startsWith('/editor/');
  const isPublicResumePage = location.pathname.startsWith('/p/');

  return (
    <AuthProvider>
      <AdminAuthProvider>
        <div className="app-root dark-theme">
          {!isAdminPage && !isPublicResumePage && <Navbar />}

          <main className="main-content">
            <Routes>
              {/* Private Isolated Admin Routes */}
              <Route
                path="/admin/login"
                element={
                  <Suspense fallback={<div className="admin-loading-screen" />}>
                    <AdminLoginPage />
                  </Suspense>
                }
              />
              <Route
                path="/admin"
                element={
                  <Suspense fallback={<div className="admin-loading-screen" />}>
                    <AdminProtectedRoute>
                      <AdminDashboardPage />
                    </AdminProtectedRoute>
                  </Suspense>
                }
              />

              {/* Standard Public & User Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/templates" element={<TemplateGalleryPage />} />
              <Route path="/p/:slug" element={<PublicResumePage />} />

              {/* Core Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/editor/:resumeId"
                element={
                  <ProtectedRoute>
                    <ResumeEditorPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/editor"
                element={
                  <ProtectedRoute>
                    <BuilderLauncher />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/builder"
                element={
                  <ProtectedRoute>
                    <BuilderLauncher />
                  </ProtectedRoute>
                }
              />

              {/* Suite Tools Hub & Specific Dashboards */}
              <Route
                path="/tools"
                element={
                  <ProtectedRoute>
                    <ToolsHubPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ai-writing"
                element={
                  <ProtectedRoute>
                    <AiWritingToolsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/utilities"
                element={
                  <ProtectedRoute>
                    <UtilitiesHubPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/upload"
                element={
                  <ProtectedRoute>
                    <AtsAnalyzerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ats-analyzer"
                element={
                  <ProtectedRoute>
                    <AtsAnalyzerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/github-analyzer"
                element={
                  <ProtectedRoute>
                    <GitHubAnalyzerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interview-prep"
                element={
                  <ProtectedRoute>
                    <InterviewPrepPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/job-matcher"
                element={
                  <ProtectedRoute>
                    <JobMatcherPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/roadmap"
                element={
                  <ProtectedRoute>
                    <CareerRoadmapPage />
                  </ProtectedRoute>
                }
              />

              {/* 404 Fallback */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>

          {!isAuthPage && !isEditorPage && !isAdminPage && !isPublicResumePage && <Footer />}
        </div>
      </AdminAuthProvider>
    </AuthProvider>
  );
}

