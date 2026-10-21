import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert';
import {
  adminApi,
  getStoredAdminToken,
  setStoredAdminToken,
  clearStoredAdminToken,
} from './adminApi.js';

describe('Admin API Client Unit Tests', () => {
  beforeEach(() => {
    clearStoredAdminToken();
  });

  test('Admin token storage management operates correctly', () => {
    assert.strictEqual(getStoredAdminToken(), null);
    setStoredAdminToken('admin-jwt-token-999');
    assert.strictEqual(getStoredAdminToken(), 'admin-jwt-token-999');
    clearStoredAdminToken();
    assert.strictEqual(getStoredAdminToken(), null);
  });

  test('Attaches Authorization header when admin token is stored', async () => {
    setStoredAdminToken('admin-test-token');

    let capturedHeaders = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedHeaders = options.headers;
      return new Response(JSON.stringify({ email: 'admin@resumez.ai', role: 'admin' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      const profile = await adminApi.auth.getMe();
      assert.strictEqual(profile.email, 'admin@resumez.ai');
      assert.strictEqual(capturedHeaders['Authorization'], 'Bearer admin-test-token');
      assert.strictEqual(capturedHeaders['Content-Type'], 'application/json');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('adminApi.auth.login sends POST to /api/v1/admin/auth/login', async () => {
    let capturedUrl = '';
    let capturedBody = null;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          access_token: 'new-admin-token',
          token_type: 'bearer',
          role: 'admin',
          email: 'admin@resumez.ai',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    };

    try {
      const res = await adminApi.auth.login('admin@resumez.ai', 'SecretPassword!');
      assert.strictEqual(res.access_token, 'new-admin-token');
      assert.match(capturedUrl, /\/api\/v1\/admin\/auth\/login$/);
      assert.strictEqual(capturedBody.email, 'admin@resumez.ai');
      assert.strictEqual(capturedBody.password, 'SecretPassword!');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('adminApi.dashboard.getOverviewStats sends GET to /api/v1/admin/stats/overview', async () => {
    let capturedUrl = '';
    let capturedMethod = '';

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedMethod = options.method;
      return new Response(
        JSON.stringify({
          total_users: 17,
          total_resumes: 4,
          recent_registrations_7d: 2,
          recent_registrations_30d: 5,
          database_connected: true,
          backend_health: { status: 'healthy' },
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    };

    try {
      const stats = await adminApi.dashboard.getOverviewStats();
      assert.match(capturedUrl, /\/api\/v1\/admin\/stats\/overview$/);
      assert.strictEqual(capturedMethod, 'GET');
      assert.strictEqual(stats.total_users, 17);
      assert.strictEqual(stats.total_resumes, 4);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('adminApi.users.list formats pagination and search query parameters', async () => {
    let capturedUrl = '';

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({
          items: [],
          total: 0,
          page: 2,
          page_size: 25,
          total_pages: 1,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    };

    try {
      await adminApi.users.list({ page: 2, pageSize: 25, search: 'alex' });
      assert.match(capturedUrl, /\/api\/v1\/admin\/users\?page=2&page_size=25&search=alex$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('401 response from admin endpoint clears admin token', async () => {
    setStoredAdminToken('expired-token');

    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(JSON.stringify({ detail: 'Invalid or expired admin authentication token.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    try {
      await assert.rejects(async () => {
        await adminApi.dashboard.getOverviewStats();
      }, /Invalid or expired admin authentication token/);

      assert.strictEqual(getStoredAdminToken(), null);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('429 rate limit response parses retry-after header', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(JSON.stringify({ detail: 'Too many failed login attempts.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '300',
        },
      });
    };

    try {
      await assert.rejects(
        async () => {
          await adminApi.auth.login('admin@resumez.ai', 'wrong');
        },
        (err) => {
          assert.strictEqual(err.status, 429);
          assert.strictEqual(err.retryAfter, 300);
          return true;
        }
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('adminApi.ai.getKeys sends GET to /api/v1/admin/ai/keys', async () => {
    let capturedUrl = '';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url) => {
      capturedUrl = url;
      return new Response(
        JSON.stringify({
          keys: [{ index: 0, masked_key: 'sk-U4ZK...2r3v', is_active: true }],
          active_provider: 'auto',
          model: 'deepseek-v4-flash',
          base_url: 'https://agentrouter.org/v1',
          total_keys: 1,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await adminApi.ai.getKeys();
      assert.strictEqual(res.keys.length, 1);
      assert.strictEqual(res.active_provider, 'auto');
      assert.match(capturedUrl, /\/api\/v1\/admin\/ai\/keys$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('adminApi.ai.addKey sends POST to /api/v1/admin/ai/keys with payload', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          keys: [{ index: 0, masked_key: 'sk-new...test', is_active: true }],
          active_provider: 'auto',
          total_keys: 1,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await adminApi.ai.addKey('sk-new-key-12345', true);
      assert.strictEqual(capturedBody.key, 'sk-new-key-12345');
      assert.strictEqual(capturedBody.set_as_active, true);
      assert.match(capturedUrl, /\/api\/v1\/admin\/ai\/keys$/);
      assert.strictEqual(res.total_keys, 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test('adminApi.ai.checkExhausted sends POST to /api/v1/admin/ai/check-exhausted', async () => {
    let capturedUrl = '';
    let capturedBody = null;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          valid: true,
          exhausted: false,
          status: 'active',
          latency_ms: 120.5,
          message: 'Key is operational',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      const res = await adminApi.ai.checkExhausted(0);
      assert.strictEqual(capturedBody.key_index, 0);
      assert.strictEqual(res.exhausted, false);
      assert.strictEqual(res.status, 'active');
      assert.match(capturedUrl, /\/api\/v1\/admin\/ai\/check-exhausted$/);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
