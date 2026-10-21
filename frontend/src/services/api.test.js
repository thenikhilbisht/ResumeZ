import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert';
import { api, getStoredToken, setStoredToken, clearStoredToken } from './api.js';

describe('API Client Unit Tests (Mocked Backend)', () => {
  beforeEach(() => {
    clearStoredToken();
  });

  test('Token storage management works correctly', () => {
    assert.strictEqual(getStoredToken(), null);
    setStoredToken('sample-jwt-token-xyz');
    assert.strictEqual(getStoredToken(), 'sample-jwt-token-xyz');
    clearStoredToken();
    assert.strictEqual(getStoredToken(), null);
  });

  test('Attaches Authorization header when token is stored', async () => {
    setStoredToken('test-bearer-token');

    let capturedHeaders = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedHeaders = options.headers;
      return new Response(JSON.stringify({ id: 1, email: 'test@example.com', is_active: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const profile = await api.auth.getMe();
      assert.strictEqual(profile.email, 'test@example.com');
      assert.strictEqual(capturedHeaders['Authorization'], 'Bearer test-bearer-token');
      assert.strictEqual(capturedHeaders['Content-Type'], 'application/json');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('auth.register sends proper payload to /api/v1/auth/register', async () => {
    let capturedUrl = '';
    let capturedBody = null;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ id: 10, email: 'alex@resumez.ai', is_active: true }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.auth.register('alex@resumez.ai', 'Password123!');
      assert.strictEqual(res.id, 10);
      assert.match(capturedUrl, /\/api\/v1\/auth\/register$/);
      assert.strictEqual(capturedBody.email, 'alex@resumez.ai');
      assert.strictEqual(capturedBody.password, 'Password123!');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('auth.login sends credentials to /api/v1/auth/login', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(JSON.stringify({ access_token: 'token-abc', token_type: 'bearer' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.auth.login('user@resumez.ai', 'Secret123!');
      assert.strictEqual(res.access_token, 'token-abc');
      assert.match(capturedUrl, /\/api\/v1\/auth\/login$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('resumes.duplicate calls /api/v1/resumes/:id/duplicate with POST', async () => {
    let capturedMethod = '';
    let capturedUrl = '';

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedMethod = options.method;
      return new Response(JSON.stringify({ id: 42, title: 'Resume (Copy)', target_job: 'Dev' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const dup = await api.resumes.duplicate(7);
      assert.strictEqual(dup.id, 42);
      assert.strictEqual(capturedMethod, 'POST');
      assert.match(capturedUrl, /\/api\/v1\/resumes\/7\/duplicate$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('401 response clears token and throws formatted error', async () => {
    setStoredToken('expired-token');

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(
        JSON.stringify({ detail: 'Invalid or expired authentication token.' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      await assert.rejects(
        async () => {
          await api.resumes.list();
        },
        (err) => {
          assert.strictEqual(err.status, 401);
          assert.match(err.message, /Invalid or expired authentication token/);
          return true;
        }
      );
      assert.strictEqual(getStoredToken(), null);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('Server 422 validation errors are parsed and formatted cleanly', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(
        JSON.stringify({
          detail: [
            { msg: 'Field required: email' },
            { msg: 'String should have at least 8 characters' },
          ],
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      await assert.rejects(
        async () => {
          await api.auth.register('', 'short');
        },
        (err) => {
          assert.strictEqual(err.status, 422);
          assert.match(err.message, /Field required: email/);
          assert.match(err.message, /at least 8 characters/);
          return true;
        }
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('Network connectivity failure throws descriptive error with cause', async () => {
    const originalFetch = globalThis.fetch;
    const networkFail = new Error('ECONNREFUSED');
    globalThis.fetch = async () => {
      throw networkFail;
    };

    try {
      await assert.rejects(
        async () => {
          await api.auth.getMe();
        },
        (err) => {
          assert.match(err.message, /Network connection failed/);
          assert.strictEqual(err.cause, networkFail);
          return true;
        }
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('analysis.scanAndAnalyze sends FormData to /api/v1/analysis/scan-and-analyze without Content-Type override', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedHeaders = null;
    let capturedBody = null;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedMethod = options.method;
      capturedHeaders = options.headers;
      capturedBody = options.body;
      return new Response(
        JSON.stringify({
          overall_score: 82,
          rating: 'Good ATS Readiness',
          categories: {},
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const mockFile = new Blob(['mock resume text content'], { type: 'application/pdf' });
      mockFile.name = 'resume.pdf';

      const result = await api.analysis.scanAndAnalyze(mockFile, 'Python Developer Needed');
      assert.strictEqual(result.overall_score, 82);
      assert.match(capturedUrl, /\/api\/v1\/analysis\/scan-and-analyze$/);
      assert.strictEqual(capturedMethod, 'POST');
      assert.strictEqual(capturedHeaders['Content-Type'], undefined);
      assert.ok(capturedBody instanceof FormData);
      assert.ok(capturedBody.has('file'));
      assert.strictEqual(capturedBody.get('job_description'), 'Python Developer Needed');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('analysis.score sends JSON payload to /api/v1/analysis/score', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedBody = null;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedMethod = options.method;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          overall_score: 75,
          rating: 'Good ATS Readiness',
          categories: {},
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const result = await api.analysis.score({ resume_id: 12, job_description: 'Staff Engineer' });
      assert.strictEqual(result.overall_score, 75);
      assert.match(capturedUrl, /\/api\/v1\/analysis\/score$/);
      assert.strictEqual(capturedMethod, 'POST');
      assert.strictEqual(capturedBody.resume_id, 12);
      assert.strictEqual(capturedBody.job_description, 'Staff Engineer');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('ai.status calls /api/v1/ai/status with GET', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({ available: true, model: 'gemini-2.5-flash', message: 'Active' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.ai.status();
      assert.strictEqual(res.available, true);
      assert.strictEqual(res.model, 'gemini-2.5-flash');
      assert.match(capturedUrl, /\/api\/v1\/ai\/status$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('ai.testConnection calls /api/v1/ai/test-connection with GET', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({ configured: true, connected: true, model: 'gemini-2.5-flash', latency_ms: 120.5, message: 'Connected' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.ai.testConnection();
      assert.strictEqual(res.connected, true);
      assert.strictEqual(res.configured, true);
      assert.match(capturedUrl, /\/api\/v1\/ai\/test-connection$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });


  test('ai.rewrite sends JSON payload to /api/v1/ai/rewrite', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          original_text: 'Built APIs',
          improved_versions: ['Architected REST APIs'],
          missing_facts_needed: ['Scale?'],
          explanation: 'Elevated action verbs',
          disclaimer: 'AI disclaimer',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.ai.rewrite({
        original_text: 'Built APIs',
        section_type: 'experience_bullet',
        tone: 'impact',
      });
      assert.strictEqual(res.improved_versions[0], 'Architected REST APIs');
      assert.strictEqual(capturedBody.original_text, 'Built APIs');
      assert.match(capturedUrl, /\/api\/v1\/ai\/rewrite$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('ai.quantifyBullet calls /api/v1/ai/quantify-bullet', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          original_bullet: 'Improved tests',
          quantified_bullet: null,
          has_sufficient_facts: false,
          questions_to_quantify: ['What was the coverage increase?'],
          explanation: 'Need coverage metric',
          disclaimer: 'No fabricated numbers',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.ai.quantifyBullet({
        bullet_text: 'Improved tests',
        supporting_facts: null,
      });
      assert.strictEqual(res.has_sufficient_facts, false);
      assert.strictEqual(res.quantified_bullet, null);
      assert.strictEqual(capturedBody.bullet_text, 'Improved tests');
      assert.match(capturedUrl, /\/api\/v1\/ai\/quantify-bullet$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('github.analyze sends POST to /api/v1/github/analyze with payload', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          profile: { username: 'testdev', public_repos: 4 },
          heuristic_score: { total_score: 82 },
          repositories: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.github.analyze({
        username_or_url: 'testdev',
        target_role: 'Backend Engineer',
      });
      assert.strictEqual(res.profile.username, 'testdev');
      assert.strictEqual(res.heuristic_score.total_score, 82);
      assert.strictEqual(capturedBody.username_or_url, 'testdev');
      assert.match(capturedUrl, /\/api\/v1\/github\/analyze$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('github.rateLimitStatus sends GET to /api/v1/github/rate-limit-status', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({ limit: 60, remaining: 58, reset_timestamp: 1700000000 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.github.rateLimitStatus();
      assert.strictEqual(res.remaining, 58);
      assert.match(capturedUrl, /\/api\/v1\/github\/rate-limit-status$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('interviewPrep.curriculum sends GET to /api/v1/interview-prep/curriculum', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({ topics: [{ slug: 'arrays' }], problems: [] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.interviewPrep.curriculum();
      assert.strictEqual(res.topics.length, 1);
      assert.match(capturedUrl, /\/api\/v1\/interview-prep\/curriculum$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('interviewPrep.questions sends GET to /api/v1/interview-prep/questions', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({ aptitude: [], reasoning: [], dsa: [], total_questions: 0 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.interviewPrep.questions();
      assert.strictEqual(res.total_questions, 0);
      assert.match(capturedUrl, /\/api\/v1\/interview-prep\/questions$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('interviewPrep.recommendations sends POST to /api/v1/interview-prep/recommendations', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({ target_company: 'Google', weeks_remaining: 8 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.interviewPrep.recommendations({
        company: 'Google',
        target_role: 'SDE I',
        experience_level: 'Entry Level',
        current_dsa_level: 'Beginner',
        hours_per_week: 10,
        target_date: '2026-12-31',
      });
      assert.strictEqual(res.target_company, 'Google');
      assert.strictEqual(capturedBody.company, 'Google');
      assert.match(capturedUrl, /\/api\/v1\/interview-prep\/recommendations$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('interviewPrep.updateProblem sends PUT to /api/v1/interview-prep/progress/problem/:id', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedMethod = options.method;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({ has_plan: true, stats: { total_solved: 1 } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await api.interviewPrep.updateProblem('two-sum', {
        status: 'solved',
        notes: 'O(N) hash map solution',
      });
      assert.strictEqual(capturedMethod, 'PUT');
      assert.match(capturedUrl, /\/api\/v1\/interview-prep\/progress\/problem\/two-sum$/);
      assert.strictEqual(capturedBody.status, 'solved');
      assert.strictEqual(res.stats.total_solved, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('500 server error does NOT clear stored token', async () => {
    setStoredToken('valid-user-token-persist');

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(
        JSON.stringify({ detail: 'Internal Server Error' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      await assert.rejects(
        async () => {
          await api.resumes.list();
        },
        (err) => {
          assert.strictEqual(err.status, 500);
          return true;
        }
      );
      // Token must remain persisted for non-auth errors
      assert.strictEqual(getStoredToken(), 'valid-user-token-persist');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('resumes.publish sends PUT to /api/v1/resumes/:id/publish with payload', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedBody = null;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedMethod = options.method;
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ id: 5, is_public: true, public_slug: 'alex-pub-slug' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.resumes.publish(5, true, 'alex-pub-slug');
      assert.strictEqual(res.is_public, true);
      assert.match(capturedUrl, /\/api\/v1\/resumes\/5\/publish$/);
      assert.strictEqual(capturedMethod, 'PUT');
      assert.strictEqual(capturedBody.is_public, true);
      assert.strictEqual(capturedBody.custom_slug, 'alex-pub-slug');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('resumes.getPublic sends GET to /api/v1/public/resumes/:slug', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(JSON.stringify({ title: 'Lead Architect', public_slug: 'test-slug', view_count: 5 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.resumes.getPublic('test-slug');
      assert.strictEqual(res.title, 'Lead Architect');
      assert.match(capturedUrl, /\/api\/v1\/public\/resumes\/test-slug$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('ai.grammarCheck sends POST to /api/v1/ai/grammar-check', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ corrected_text: 'Fixed text.', issues_count: 1 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.ai.grammarCheck('Original text with error');
      assert.strictEqual(res.corrected_text, 'Fixed text.');
      assert.match(capturedUrl, /\/api\/v1\/ai\/grammar-check$/);
      assert.strictEqual(capturedBody.text, 'Original text with error');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('utilities.percentageCalc sends POST to /api/v1/utilities/percentage-calc', async () => {
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ result_value: 50.0, formatted_result: '+50.00%' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.utilities.percentageCalc({ calc_type: 'percentage_change', val1: 100, val2: 150 });
      assert.strictEqual(res.result_value, 50.0);
      assert.strictEqual(capturedBody.val1, 100);
      assert.strictEqual(capturedBody.val2, 150);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('utilities.salaryConvert sends POST to /api/v1/utilities/salary-convert', async () => {
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ currency: 'USD', breakdown: { annual: 100000 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.utilities.salaryConvert({ amount: 100000, period: 'annual' });
      assert.strictEqual(res.breakdown.annual, 100000);
      assert.strictEqual(capturedBody.amount, 100000);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('utilities.extractEmails sends POST to /api/v1/utilities/extract-emails', async () => {
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ total_found: 1, unique_count: 1, emails: ['dev@resumez.ai'] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.utilities.extractEmails('Email dev@resumez.ai for questions');
      assert.strictEqual(res.unique_count, 1);
      assert.strictEqual(capturedBody.text, 'Email dev@resumez.ai for questions');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('career.roadmap sends POST to /api/v1/career/roadmap', async () => {
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedBody = JSON.parse(options.body);
      return new Response(JSON.stringify({ target_role: 'Staff Engineer', milestones: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const res = await api.career.roadmap({ current_role: 'Senior Engineer', target_role: 'Staff Engineer' });
      assert.strictEqual(res.target_role, 'Staff Engineer');
      assert.strictEqual(capturedBody.current_role, 'Senior Engineer');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

