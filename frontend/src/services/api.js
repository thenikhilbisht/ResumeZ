/**
 * Centralized API client for ResumeZ AI
 * Communicates with the FastAPI backend at VITE_API_URL or http://localhost:8000
 */

const rawBase =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL)) ||
  'http://localhost:8000';
const API_BASE = rawBase.replace(/\/+$/, '');
const TOKEN_KEY = 'resumez_auth_token';

// In-memory token fallback for non-browser/test environments
let memoryToken = null;

export const getStoredToken = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(TOKEN_KEY) || memoryToken;
    }
    return memoryToken;
  } catch {
    return memoryToken;
  }
};

export const setStoredToken = (token) => {
  try {
    if (typeof localStorage !== 'undefined') {
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_KEY);
      }
    } else {
      memoryToken = token;
    }
  } catch (err) {
    memoryToken = token;
    console.error('Failed to update local storage token:', err);
  }
};

export const clearStoredToken = () => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
    }
    memoryToken = null;
  } catch (err) {
    memoryToken = null;
    console.error('Failed to clear local storage token:', err);
  }
};

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const token = getStoredToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error(
      `Network connection failed. Please ensure the backend server is running at ${API_BASE}.`,
      { cause: networkError }
    );
  }

  // Handle unauthorized/expired token
  if (response.status === 401 && endpoint !== '/api/v1/auth/login') {
    clearStoredToken();
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event('resumez:unauthorized'));
    }
  }

  let data;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    try {
      data = await response.text();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    let errorMessage = 'An unexpected error occurred.';
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') {
        errorMessage = data.detail;
      } else if (Array.isArray(data.detail)) {
        // FastAPI 422 validation errors
        errorMessage = data.detail.map((err) => err.msg || JSON.stringify(err)).join(', ');
      } else if (data.error && data.error.message) {
        errorMessage = data.error.message;
      }
    } else if (typeof data === 'string' && data.trim()) {
      errorMessage = data;
    } else if (response.statusText) {
      errorMessage = `Server returned ${response.status}: ${response.statusText}`;
    }

    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // Auth endpoints
  auth: {
    register: (email, password) =>
      request('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),

    login: (email, password) =>
      request('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),

    getMe: () =>
      request('/api/v1/auth/me', {
        method: 'GET',
      }),
  },

  // Resume endpoints
  resumes: {
    list: () =>
      request('/api/v1/resumes', {
        method: 'GET',
      }),

    get: (id) =>
      request(`/api/v1/resumes/${id}`, {
        method: 'GET',
      }),

    create: (payload = {}) =>
      request('/api/v1/resumes', {
        method: 'POST',
        body: JSON.stringify({
          title: payload.title || 'Untitled Resume',
          target_job: payload.target_job || null,
          resume_data: payload.resume_data || {},
        }),
      }),

    update: (id, payload) =>
      request(`/api/v1/resumes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: payload.title,
          target_job: payload.target_job || null,
          resume_data: payload.resume_data || {},
        }),
      }),

    delete: (id) =>
      request(`/api/v1/resumes/${id}`, {
        method: 'DELETE',
      }),

    duplicate: (id) =>
      request(`/api/v1/resumes/${id}/duplicate`, {
        method: 'POST',
      }),

    publish: (id, is_public, custom_slug = null) =>
      request(`/api/v1/resumes/${id}/publish`, {
        method: 'PUT',
        body: JSON.stringify({ is_public, custom_slug }),
      }),

    getPublic: (slug) =>
      request(`/api/v1/public/resumes/${encodeURIComponent(slug)}`, {
        method: 'GET',
      }),

    parseUpload: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return request('/api/v1/resumes/parse-upload', {
        method: 'POST',
        body: formData,
      });
    },
  },

  // ATS Analysis & Scanner endpoints
  analysis: {
    scanAndAnalyze: (file, jobDescription = '') => {
      const formData = new FormData();
      formData.append('file', file);
      if (jobDescription && jobDescription.trim()) {
        formData.append('job_description', jobDescription.trim());
      }
      return request('/api/v1/analysis/scan-and-analyze', {
        method: 'POST',
        body: formData,
      });
    },

    score: (payload = {}) =>
      request('/api/v1/analysis/score', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // Gemini AI Assistant endpoints
  ai: {
    status: () =>
      request('/api/v1/ai/status', {
        method: 'GET',
      }),

    testConnection: () =>
      request('/api/v1/ai/test-connection', {
        method: 'GET',
      }),

    suggestions: (payload = {}) =>
      request('/api/v1/ai/suggestions', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    rewrite: (payload = {}) =>
      request('/api/v1/ai/rewrite', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    jobFit: (payload = {}) =>
      request('/api/v1/ai/job-fit', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    quantifyBullet: (payload = {}) =>
      request('/api/v1/ai/quantify-bullet', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    grammarCheck: (text, contextType = 'resume') =>
      request('/api/v1/ai/grammar-check', {
        method: 'POST',
        body: JSON.stringify({ text, context_type: contextType }),
      }),

    generateSummary: (payload = {}) =>
      request('/api/v1/ai/summary-generator', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    coverLetter: (payload = {}) =>
      request('/api/v1/ai/cover-letter', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    jobEmail: (payload = {}) =>
      request('/api/v1/ai/job-email', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    optimizeLinkedIn: (payload = {}) =>
      request('/api/v1/ai/linkedin-optimize', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    generateBio: (payload = {}) =>
      request('/api/v1/ai/bio-generator', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    improveBullet: (payload = {}) =>
      request('/api/v1/ai/improve-bullet', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // Career Roadmap
  career: {
    roadmap: (payload = {}) =>
      request('/api/v1/career/roadmap', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // GitHub Profile Analyzer endpoints
  github: {
    analyze: (payload = {}) =>
      request('/api/v1/github/analyze', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    rateLimitStatus: () =>
      request('/api/v1/github/rate-limit-status', {
        method: 'GET',
      }),
  },

  // Interview Prep & DSA Practice Planner endpoints
  interviewPrep: {
    curriculum: () =>
      request('/api/v1/interview-prep/curriculum', {
        method: 'GET',
      }),

    questions: () =>
      request('/api/v1/interview-prep/questions', {
        method: 'GET',
      }),

    recommendations: (payload = {}) =>
      request('/api/v1/interview-prep/recommendations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    getProgress: () =>
      request('/api/v1/interview-prep/progress', {
        method: 'GET',
      }),

    saveProgress: (payload = {}) =>
      request('/api/v1/interview-prep/progress', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    updateProblem: (problemId, payload = {}) =>
      request(`/api/v1/interview-prep/progress/problem/${encodeURIComponent(problemId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),

    feedback: (payload = {}) =>
      request('/api/v1/interview-prep/feedback', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    resumeQuestions: (payload = {}) =>
      request('/api/v1/interview-prep/resume-questions', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // Utility Tools endpoints
  utilities: {
    percentageCalc: (payload = {}) =>
      request('/api/v1/utilities/percentage-calc', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    salaryConvert: (payload = {}) =>
      request('/api/v1/utilities/salary-convert', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    extractEmails: (text) =>
      request('/api/v1/utilities/extract-emails', {
        method: 'POST',
        body: JSON.stringify({ text }),
      }),

    extractEmailsFile: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return request('/api/v1/utilities/extract-emails-file', {
        method: 'POST',
        body: formData,
      });
    },

    safeUrl: (payload = {}) =>
      request('/api/v1/utilities/safe-url', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
};

