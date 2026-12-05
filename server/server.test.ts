// @vitest-environment node
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { parseMedlinePlusXml } from './services/medlineplus';

describe('MediSense AI API — Security & Validation Suite', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it('sets strict security headers (CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy)', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['cache-control']).toContain('no-store');
    expect(res.headers['permissions-policy']).toContain('camera=()');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rejects disallowed CORS origins and allows configured origins', async () => {
    const app = createApp({ allowedOrigins: ['http://localhost:5173'] });

    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const blocked = await request(app)
      .get('/api/health')
      .set('Origin', 'https://malicious.example.com');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error).toContain('CORS');
  });

  it('rejects malformed JSON with HTTP 400 and no stack trace', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/ai-explainer')
      .set('Content-Type', 'application/json')
      .send('{"question": "broken json');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Malformed JSON request body.');
    expect(JSON.stringify(res.body)).not.toContain('SyntaxError');
    expect(JSON.stringify(res.body)).not.toContain('at ');
  });

  it('rejects oversized payloads (>16 KB) with HTTP 413', async () => {
    const app = createApp();
    const largeString = 'a'.repeat(20_000);
    const res = await request(app)
      .post('/api/ai-explainer')
      .send({ question: largeString, syntheticDemo: true });

    expect(res.status).toBe(413);
    expect(res.body.error).toContain('16 KB');
  });

  it('blocks XSS payloads in MedlinePlus search terms via Zod validation', async () => {
    const app = createApp();
    const res = await request(app).get('/api/medlineplus').query({
      term: '<script>alert(1)</script>',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('unsupported characters');
  });

  it('sanitizes unsafe external MedlinePlus XML responses and strips untrusted URLs', () => {
    const maliciousXml = `
      <nlmSearchResult>
        <count>2</count>
        <list>
          <document url="https://medlineplus.gov/fever.html">
            <content name="title">Fever &lt;script&gt;alert('xss')&lt;/script&gt;</content>
            <content name="snippet">&lt;b&gt;Elevated temperature&lt;/b&gt; &lt;img src=x onerror=alert(1)&gt; overview.</content>
            <content name="organizationName">National Library of Medicine</content>
          </document>
          <document url="javascript:alert(1)">
            <content name="title">Evil Link</content>
            <content name="snippet">Should be dropped</content>
          </document>
          <document url="https://evil.example.com/phish">
            <content name="title">Untrusted Domain</content>
            <content name="snippet">Should also be dropped</content>
          </document>
        </list>
      </nlmSearchResult>
    `;

    const parsed = parseMedlinePlusXml(maliciousXml, 'fever');
    expect(parsed.results).toHaveLength(1);
    expect(parsed.results[0]?.title).toBe('Fever');
    expect(parsed.results[0]?.snippet).not.toContain('<script');
    expect(parsed.results[0]?.snippet).not.toContain('onerror');
    expect(parsed.results[0]?.url).toBe('https://medlineplus.gov/fever.html');
  });

  it('enforces rate limiting with HTTP 429', async () => {
    const mockFetch = (async () =>
      new Response('<nlmSearchResult><count>0</count></nlmSearchResult>', {
        status: 200,
      })) as typeof fetch;

    const app = createApp({ medlineRateLimitMax: 2, fetchImpl: mockFetch });

    const r1 = await request(app).get('/api/medlineplus?term=fever');
    const r2 = await request(app).get('/api/medlineplus?term=fever');
    const r3 = await request(app).get('/api/medlineplus?term=fever');

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
  });

  it('blocks PII and personal diagnosis requests on /api/ai-explainer', async () => {
    const app = createApp();

    const emailRes = await request(app).post('/api/ai-explainer').send({
      question: 'My email is patient@example.com, explain blood pressure',
      syntheticDemo: true,
    });
    expect(emailRes.status).toBe(400);
    expect(emailRes.body.privacyBlocked).toBe(true);

    const diagnoseRes = await request(app).post('/api/ai-explainer').send({
      question: 'Please diagnose me and prescribe me antibiotics',
      syntheticDemo: true,
    });
    expect(diagnoseRes.status).toBe(400);
    expect(diagnoseRes.body.privacyBlocked).toBe(true);
  });

  it('gracefully falls back when GEMINI_API_KEY is unset and never leaks secrets', async () => {
    delete process.env.GEMINI_API_KEY;
    const app = createApp();

    const res = await request(app).post('/api/ai-explainer').send({
      question: 'How does blood pressure work?',
      syntheticDemo: true,
    });

    expect(res.status).toBe(200);
    expect(res.body.aiConfigured).toBe(false);
    expect(res.body.mode).toBe('fallback');
    expect(res.body.answer).toContain('systolic');

    // Also verify when a synthetic key is set and upstream fails, the key is NEVER leaked
    process.env.GEMINI_API_KEY = 'SUPER_SECRET_TEST_KEY_999';
    const failingFetch = (async () => {
      throw new Error('Upstream failed with key SUPER_SECRET_TEST_KEY_999');
    }) as typeof fetch;

    const appWithKey = createApp({ fetchImpl: failingFetch });
    const resWithKey = await request(appWithKey).post('/api/ai-explainer').send({
      question: 'How does blood pressure work?',
      syntheticDemo: true,
    });

    expect(resWithKey.status).toBe(200);
    expect(JSON.stringify(resWithKey.body)).not.toContain('SUPER_SECRET_TEST_KEY_999');
  });

  it('overrides AI with deterministic emergency guidance even when phrased as a personal symptom', async () => {
    const app = createApp();
    const res = await request(app).post('/api/ai-explainer').send({
      question: 'I am experiencing severe chest pain and difficulty breathing right now',
      syntheticDemo: true,
    });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('emergency_redirect');
    expect(res.body.emergencyDetected).toBe(true);
    expect(res.body.answer).toContain('112');
  });

  it('refuses medication dosage and discontinuation requests deterministically', async () => {
    const app = createApp();

    const dosageRes = await request(app).post('/api/ai-explainer').send({
      question: 'What is the recommended dosage of amoxicillin in mg?',
      syntheticDemo: true,
    });
    expect(dosageRes.status).toBe(400);
    expect(dosageRes.body.privacyBlocked).toBe(true);

    const stopMedRes = await request(app).post('/api/ai-explainer').send({
      question: 'Should I stop taking my prescribed blood pressure medication?',
      syntheticDemo: true,
    });
    expect(stopMedRes.status).toBe(400);
    expect(stopMedRes.body.privacyBlocked).toBe(true);
  });

  it('gracefully falls back when upstream Gemini returns unexpected malformed JSON', async () => {
    process.env.GEMINI_API_KEY = 'SYNTHETIC_KEY_FOR_MALFORMED_TEST';
    const malformedFetch = (async () =>
      new Response(JSON.stringify({ unexpectedField: 123 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const app = createApp({ fetchImpl: malformedFetch });
    const res = await request(app).post('/api/ai-explainer').send({
      question: 'How does blood pressure work?',
      syntheticDemo: true,
    });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('fallback');
    expect(res.body.answer).toContain('systolic');
    expect(JSON.stringify(res.body)).not.toContain('SYNTHETIC_KEY_FOR_MALFORMED_TEST');
  });

  it('allows the production GitHub Pages origin in default CORS configuration', async () => {
    const app = createApp();
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://ansh339412.github.io');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('https://ansh339412.github.io');
  });

  it('returns verified hospital records for Talwara / Mukerian / Hoshiarpur and handles upstream failures without fabricating data', async () => {
    const mockOverpassFetch = (async () =>
      new Response(
        JSON.stringify({
          elements: [
            {
              id: 1001,
              type: 'node',
              lat: 31.9512,
              lon: 75.8691,
              timestamp: '2026-06-01T10:00:00Z',
              tags: {
                name: 'BBMB Hospital Talwara',
                amenity: 'hospital',
                'addr:city': 'Talwara',
                'addr:state': 'Punjab',
                emergency: 'yes',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const app = createApp({ fetchImpl: mockOverpassFetch });
    const okRes = await request(app).get('/api/hospitals?location=Talwara&radiusKm=25');
    expect(okRes.status).toBe(200);
    expect(okRes.body.hospitals).toHaveLength(1);
    expect(okRes.body.hospitals[0].name).toBe('BBMB Hospital Talwara');
    expect(okRes.body.hospitals[0].emergencyServiceStatus).toBe('reported_yes');
    expect(okRes.body.hospitals[0].contactPhone).toBeNull();

    // Upstream failure must return empty list + fallback notice (never fabricated hospitals)
    const failingApp = createApp({
      fetchImpl: (async () => {
        throw new Error('Network error');
      }) as typeof fetch,
    });
    const failRes = await request(failingApp).get('/api/hospitals?location=Mukerian&radiusKm=25');
    expect(failRes.status).toBe(200);
    expect(failRes.body.fallback).toBe(true);
    expect(failRes.body.hospitals).toHaveLength(0);
  });
});
