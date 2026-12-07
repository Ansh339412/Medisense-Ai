// @vitest-environment node
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from './app';
import {
  classifyHealthcareFacility,
  clearHospitalServiceCaches,
  deduplicateAndSortFacilities,
  haversineDistanceKm,
} from './services/hospitals';
import { parseMedlinePlusXml } from './services/medlineplus';
import { MemorySharedStore, UpstashRedisStore } from './services/sharedStore';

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
    expect(res.body.providerStatus).toBe('provider_unavailable_fallback');
    expect(res.body.sources?.length).toBeGreaterThan(0);
    expect(res.body.answer).toContain('systolic');
    expect(JSON.stringify(res.body)).not.toContain('SYNTHETIC_KEY_FOR_MALFORMED_TEST');
  });

  it('allows the authoritative Vercel production origin in default CORS configuration', async () => {
    const app = createApp();
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://medisense-ai-two.vercel.app');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('https://medisense-ai-two.vercel.app');
  });

  it('validates hospital coordinates strictly, performs reverse geocoding, filters by radius, classifies facilities, and never fabricates data', async () => {
    clearHospitalServiceCaches();
    const baseApp = createApp();

    // Missing both coords and location -> 400
    const emptyRes = await request(baseApp).get('/api/hospitals?radiusKm=10');
    expect(emptyRes.status).toBe(400);

    // Incomplete coordinate pair -> 400
    const halfCoords = await request(baseApp).get('/api/hospitals?lat=28.6139&radiusKm=10');
    expect(halfCoords.status).toBe(400);
    expect(halfCoords.body.error).toContain('Both latitude and longitude');

    // Invalid out-of-range latitude -> 400
    const invalidCoords = await request(baseApp).get('/api/hospitals?lat=99&lng=77&radiusKm=10');
    expect(invalidCoords.status).toBe(400);

    // Coordinate search with reverse geocoding + strict radius filter + hospital vs clinic classification
    const mockFetch = (async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes('/reverse')) {
        return new Response(
          JSON.stringify({
            address: {
              suburb: 'Connaught Place',
              city: 'New Delhi',
              state: 'Delhi',
              country: 'India',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (urlStr.includes('overpass')) {
        return new Response(
          JSON.stringify({
            elements: [
              {
                id: 101,
                type: 'node',
                lat: 28.620,
                lon: 77.210,
                timestamp: '2026-06-01T10:00:00Z',
                tags: {
                  name: 'Central Government Hospital',
                  amenity: 'hospital',
                  emergency: 'yes',
                },
              },
              {
                id: 102,
                type: 'node',
                lat: 28.615,
                lon: 77.211,
                tags: {
                  name: 'Neighborhood Health Clinic',
                  amenity: 'clinic',
                },
              },
              {
                id: 103,
                type: 'node',
                lat: 28.800, // ~20 km away -> MUST be filtered out for radiusKm=10
                lon: 77.210,
                tags: {
                  name: 'Far Away Hospital',
                  amenity: 'hospital',
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      // Nominatim duplicate of Central Government Hospital to verify deduplication
      return new Response(
        JSON.stringify([
          {
            place_id: 999,
            name: 'Central Government Hospital',
            display_name: 'Central Government Hospital, New Delhi',
            lat: '28.6201',
            lon: '77.2101',
            type: 'hospital',
            extratags: { phone: '+91-11-23456789' },
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const app = createApp({ fetchImpl: mockFetch });
    const okRes = await request(app).get('/api/hospitals?lat=28.6139&lng=77.2090&radiusKm=10');
    expect(okRes.status).toBe(200);
    expect(okRes.body.locationLabel).toBe('Connaught Place, New Delhi, Delhi');
    expect(okRes.body.hospitals).toHaveLength(2); // Far Away Hospital excluded + duplicate merged
    expect(okRes.body.hospitals[0].name).toBe('Central Government Hospital');
    expect(okRes.body.hospitals[0].facilityGroup).toBe('hospital');
    expect(okRes.body.hospitals[0].facilityCategory).toBe('government_hospital');
    expect(okRes.body.hospitals[0].contactPhone).toBe('+91-11-23456789'); // Enriched from dedupe
    expect(okRes.body.hospitals[1].name).toBe('Neighborhood Health Clinic');
    expect(okRes.body.hospitals[1].facilityGroup).toBe('clinic_or_other');

    // Upstream failure must return approximate label + empty list + fallback (never Talwara or fabricated data)
    clearHospitalServiceCaches();
    const failingApp = createApp({
      fetchImpl: (async () => {
        throw new Error('Network error');
      }) as typeof fetch,
    });
    const failRes = await request(failingApp).get('/api/hospitals?lat=51.5074&lng=-0.1278&radiusKm=10');
    expect(failRes.status).toBe(200);
    expect(failRes.body.fallback).toBe(true);
    expect(failRes.body.locationLabel).toBe('Approximate detected location');
    expect(failRes.body.hospitals).toHaveLength(0);
  });

  it('classifies healthcare categories accurately and computes Haversine distances', () => {
    expect(classifyHealthcareFacility('District Civil Hospital', { amenity: 'hospital' }).facilityCategory).toBe(
      'government_hospital'
    );
    expect(classifyHealthcareFacility('City Clinic', { amenity: 'clinic' }).facilityGroup).toBe(
      'clinic_or_other'
    );
    expect(classifyHealthcareFacility('Block CHC', { amenity: 'clinic' }).facilityCategory).toBe(
      'community_health_centre'
    );
    expect(haversineDistanceKm(28.6139, 77.209, 28.6139, 77.209)).toBe(0);
    expect(deduplicateAndSortFacilities([])).toEqual([]);
  });

  it('returns ambiguousLocations instead of silently choosing the wrong city when multiple localities match', async () => {
    clearHospitalServiceCaches();
    const mockAmbiguousFetch = (async () =>
      new Response(
        JSON.stringify([
          {
            lat: '39.7817',
            lon: '-89.6501',
            display_name: 'Springfield, Illinois, United States',
            address: { city: 'Springfield', state: 'Illinois', country: 'United States' },
          },
          {
            lat: '37.2090',
            lon: '-93.2923',
            display_name: 'Springfield, Missouri, United States',
            address: { city: 'Springfield', state: 'Missouri', country: 'United States' },
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const app = createApp({ fetchImpl: mockAmbiguousFetch });
    const res = await request(app).get('/api/hospitals?location=Springfield&countryCode=US&radiusKm=10');
    expect(res.status).toBe(200);
    expect(res.body.ambiguousLocations).toHaveLength(2);
    expect(res.body.hospitals).toHaveLength(0);
  });

  it('enforces a stricter degraded local rate limit (never unlimited) when distributed Redis fails', async () => {
    const brokenRedisFetch = (async () => {
      throw new Error('Redis connection refused');
    }) as typeof fetch;
    const degradedStore = new UpstashRedisStore(
      'https://example-upstash.upstash.io',
      'fake-token',
      brokenRedisFetch
    );

    const mockMedlineFetch = (async () =>
      new Response('<nlmSearchResult><count>0</count></nlmSearchResult>', { status: 200 })) as typeof fetch;

    const app = createApp({
      sharedStore: degradedStore,
      medlineRateLimitMax: 9, // degraded cap = floor(9/3) = 3
      fetchImpl: mockMedlineFetch,
    });

    expect((await request(app).get('/api/medlineplus?term=fever')).status).toBe(200);
    expect((await request(app).get('/api/medlineplus?term=fever')).status).toBe(200);
    expect((await request(app).get('/api/medlineplus?term=fever')).status).toBe(200);
    expect((await request(app).get('/api/medlineplus?term=fever')).status).toBe(429);
  });

  it('uses shared cache to avoid duplicate reverse-geocoding & hospital upstream calls for the same rounded area', async () => {
    const sharedStore = new MemorySharedStore();
    let fetchCount = 0;
    const countingFetch = (async (url: string | URL) => {
      fetchCount += 1;
      const u = String(url);
      if (u.includes('/reverse')) {
        return new Response(JSON.stringify({ address: { city: 'Pune', state: 'Maharashtra' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ elements: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const app = createApp({ sharedStore, fetchImpl: countingFetch });
    await request(app).get('/api/hospitals?lat=18.5204&lng=73.8567&radiusKm=10');
    const callsAfterFirst = fetchCount;
    await request(app).get('/api/hospitals?lat=18.5204&lng=73.8567&radiusKm=10');
    expect(fetchCount).toBe(callsAfterFirst);
  });

  it('returns honest provider_unavailable_fallback when Gemini request times out (AbortError)', async () => {
    process.env.GEMINI_API_KEY = 'SYNTHETIC_KEY_TIMEOUT_TEST';
    const abortingFetch = (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    const app = createApp({ fetchImpl: abortingFetch });
    const res = await request(app).post('/api/ai-explainer').send({
      question: 'How does blood pressure work?',
      syntheticDemo: true,
    });

    expect(res.status).toBe(200);
    expect(res.body.mode).toBe('fallback');
    expect(res.body.providerStatus).toBe('provider_unavailable_fallback');
    expect(res.body.sources?.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain('SYNTHETIC_KEY_TIMEOUT_TEST');
  });
});
