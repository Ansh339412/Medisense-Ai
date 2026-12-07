import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { z } from 'zod';
import { detectEmergencyKeywords } from '../src/engine/safetyEngine.js';
import { checkPrivacyAndPersonalData, explainHealthConcept } from './services/aiExplainer.js';
import { searchNearbyHospitals } from './services/hospitals.js';
import { searchMedlinePlus } from './services/medlineplus.js';
import { createSharedStore, type SharedStore } from './services/sharedStore.js';

export interface AppOptions {
  allowedOrigins?: string[];
  medlineRateLimitMax?: number;
  aiRateLimitMax?: number;
  hospitalsRateLimitMax?: number;
  fetchImpl?: typeof fetch;
  sharedStore?: SharedStore;
}

const hospitalsQuerySchema = z
  .object({
    location: z
      .string()
      .trim()
      .min(2, 'Location must be at least 2 characters.')
      .max(100, 'Location must be 100 characters or fewer.')
      .regex(/^[a-zA-Z0-9\s,.\-()'/]+$/, 'Location contains unsupported characters.')
      .optional(),
    lat: z.coerce
      .number()
      .min(-90, 'Latitude must be between -90 and 90.')
      .max(90, 'Latitude must be between -90 and 90.')
      .optional(),
    lng: z.coerce
      .number()
      .min(-180, 'Longitude must be between -180 and 180.')
      .max(180, 'Longitude must be between -180 and 180.')
      .optional(),
    radiusKm: z.coerce.number().min(1).max(50).default(10),
    countryCode: z
      .string()
      .trim()
      .regex(/^[A-Z]{2,5}$/)
      .optional(),
  })
  .superRefine((data, ctx) => {
    const hasLat = typeof data.lat === 'number' && Number.isFinite(data.lat);
    const hasLng = typeof data.lng === 'number' && Number.isFinite(data.lng);
    const hasLocation = Boolean(data.location && data.location.trim().length >= 2);

    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Both latitude and longitude must be provided together.',
      });
    }
    if (!hasLat && !hasLng && !hasLocation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide either a valid latitude/longitude pair or a location query.',
      });
    }
  });

const medlineQuerySchema = z.object({
  term: z
    .string()
    .trim()
    .min(2, 'Search term must be at least 2 characters.')
    .max(100, 'Search term must be 100 characters or fewer.')
    .regex(/^[a-zA-Z0-9\s\-',()/]+$/, 'Search term contains unsupported characters.'),
});

const aiExplainerBodySchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(5, 'Please enter an educational question of at least 5 characters.')
      .max(400, 'Question must be 400 characters or fewer.'),
    syntheticDemo: z.literal(true, {
      message: 'Requests must confirm general educational usage only.',
    }),
  })
  .strict();

function extractClientIp(req: Request): string {
  // With `trust proxy = 1`, Express safely resolves the client IP from Vercel's proxy header
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function createSharedRateLimiter(
  store: SharedStore,
  routeKey: string,
  maxRequests: number,
  windowSeconds: number,
  errorMessage: string
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const clientIp = extractClientIp(req);
    const key = `medisense:rl:${routeKey}:${clientIp}`;
    const result = await store.incrementWindow(key, windowSeconds);

    // If distributed Redis failed, enforce a stricter degraded local guard (never unlimited)
    const effectiveLimit =
      result.storeMode === 'degraded_local_guard'
        ? Math.max(3, Math.floor(maxRequests / 3))
        : maxRequests;

    const remaining = Math.max(0, effectiveLimit - result.count);
    const resetSec = Math.max(1, Math.ceil((result.resetAtMs - Date.now()) / 1000));

    res.setHeader('RateLimit-Limit', String(effectiveLimit));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSec));

    if (result.count > effectiveLimit) {
      res.status(429).json({ error: errorMessage });
      return;
    }

    next();
  };
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ].filter(Boolean);

  const envOrigins = (
    process.env.ALLOWED_ORIGINS ??
    'http://localhost:5173,http://127.0.0.1:5173,https://medisense-ai-two.vercel.app'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins =
    options.allowedOrigins ?? Array.from(new Set([...envOrigins, ...vercelOrigins]));
  const fetchImpl = options.fetchImpl ?? fetch;
  const store = options.sharedStore ?? createSharedStore(fetchImpl);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'no-referrer' },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      noSniff: true,
    })
  );

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    })
  );

  app.use(express.json({ limit: '16kb', strict: true }));

  const medlineLimiter = createSharedRateLimiter(
    store,
    'medlineplus',
    options.medlineRateLimitMax ?? 30,
    60,
    'Too many health library requests. Please wait a minute and try again.'
  );

  const aiLimiter = createSharedRateLimiter(
    store,
    'ai-explainer',
    options.aiRateLimitMax ?? 15,
    60,
    'Too many AI explainer requests. Please wait a minute and try again.'
  );

  const hospitalsLimiter = createSharedRateLimiter(
    store,
    'hospitals',
    options.hospitalsRateLimitMax ?? 20,
    60,
    'Too many hospital directory requests. Please wait a minute and try again.'
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiKeyConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
    res.json({
      status: 'ok',
      service: 'MediSense AI API',
      aiConfigured: aiKeyConfigured,
      aiKeyConfigured,
      aiStatusNote: aiKeyConfigured
        ? 'API key configured on server; live provider reachability is verified per request with curated fallback.'
        : 'No GEMINI_API_KEY configured; serving curated educational fallback.',
      rateLimitStore: store.mode,
      hospitalProvider: process.env.GOOGLE_MAPS_API_KEY?.trim()
        ? 'google_places'
        : 'openstreetmap',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/hospitals', hospitalsLimiter, async (req: Request, res: Response) => {
    const parsed = hospitalsQuerySchema.safeParse({
      location: req.query.location,
      lat: req.query.lat,
      lng: req.query.lng,
      radiusKm: req.query.radiusKm,
      countryCode: req.query.countryCode,
    });
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid hospital search parameters.',
      });
      return;
    }

    const result = await searchNearbyHospitals(parsed.data, fetchImpl, store);
    res.json(result);
  });

  app.get('/api/medlineplus', medlineLimiter, async (req: Request, res: Response) => {
    const parsed = medlineQuerySchema.safeParse({ term: req.query.term });
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid search term.',
      });
      return;
    }

    const result = await searchMedlinePlus(parsed.data.term, fetchImpl);
    res.json(result);
  });

  app.post('/api/ai-explainer', aiLimiter, async (req: Request, res: Response) => {
    const parsed = aiExplainerBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid request payload.',
      });
      return;
    }

    // Deterministic emergency check ALWAYS runs before privacy blocking and AI
    if (detectEmergencyKeywords(parsed.data.question).length > 0) {
      const emergencyResult = await explainHealthConcept(parsed.data.question, fetchImpl);
      res.json(emergencyResult);
      return;
    }

    const privacyBlockMessage = checkPrivacyAndPersonalData(parsed.data.question);
    if (privacyBlockMessage) {
      res.status(400).json({
        error: privacyBlockMessage,
        privacyBlocked: true,
      });
      return;
    }

    const result = await explainHealthConcept(parsed.data.question, fetchImpl);
    res.json(result);
  });

  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: Request,
      res: Response,
      _next: NextFunction
    ) => {
      if (err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
        res.status(403).json({ error: 'Origin is not permitted by CORS policy.' });
        return;
      }
      if (err.type === 'entity.too.large' || err.status === 413) {
        res.status(413).json({ error: 'Request payload exceeds the 16 KB security limit.' });
        return;
      }
      if (err instanceof SyntaxError && err.status === 400) {
        res.status(400).json({ error: 'Malformed JSON request body.' });
        return;
      }
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  );

  return app;
}
