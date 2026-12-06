import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { detectEmergencyKeywords } from '../src/engine/safetyEngine.js';
import { checkPrivacyAndPersonalData, explainHealthConcept } from './services/aiExplainer.js';
import { searchNearbyHospitals } from './services/hospitals.js';
import { searchMedlinePlus } from './services/medlineplus.js';

export interface AppOptions {
  allowedOrigins?: string[];
  medlineRateLimitMax?: number;
  aiRateLimitMax?: number;
  hospitalsRateLimitMax?: number;
  fetchImpl?: typeof fetch;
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
    lat: z.coerce.number().min(-90, 'Latitude must be between -90 and 90.').max(90, 'Latitude must be between -90 and 90.').optional(),
    lng: z.coerce.number().min(-180, 'Longitude must be between -180 and 180.').max(180, 'Longitude must be between -180 and 180.').optional(),
    radiusKm: z.coerce.number().min(1).max(50).default(10),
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
      message: 'Requests must confirm synthetic/general educational usage only.',
    }),
  })
  .strict();

export function createApp(options: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');

  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ].filter(Boolean);

  const envOrigins = (
    process.env.ALLOWED_ORIGINS ??
    'http://localhost:5173,http://127.0.0.1:5173,https://ansh339412.github.io'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = options.allowedOrigins ?? Array.from(new Set([...envOrigins, ...vercelOrigins]));
  const fetchImpl = options.fetchImpl ?? fetch;

  // Security Headers & Content Security Policy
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

  // Prevent caching of health/API responses and restrict browser features
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Strict CORS Allowlist
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server / curl without Origin header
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

  // Strict JSON body size limit (16 KB)
  app.use(express.json({ limit: '16kb', strict: true }));

  // Rate limiters
  const medlineLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: options.medlineRateLimitMax ?? 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many health library requests. Please wait a minute and try again.',
    },
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: options.aiRateLimitMax ?? 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many AI explainer requests. Please wait a minute and try again.',
    },
  });

  const hospitalsLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: options.hospitalsRateLimitMax ?? 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many hospital directory requests. Please wait a minute and try again.',
    },
  });

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'MediSense AI API',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      hospitalProvider: process.env.GOOGLE_MAPS_API_KEY?.trim()
        ? 'google_places'
        : 'openstreetmap_overpass',
      timestamp: new Date().toISOString(),
    });
  });

  // Real Hospital Discovery endpoint (OpenStreetMap Overpass / optional Google Places)
  app.get('/api/hospitals', hospitalsLimiter, async (req: Request, res: Response) => {
    const parsed = hospitalsQuerySchema.safeParse({
      location: req.query.location,
      lat: req.query.lat,
      lng: req.query.lng,
      radiusKm: req.query.radiusKm,
    });
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid hospital search parameters.',
      });
      return;
    }

    const result = await searchNearbyHospitals(parsed.data, fetchImpl);
    res.json(result);
  });

  // MedlinePlus Knowledge Engine proxy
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

  // Optional AI Health Explainer (synthetic/general education only)
  app.post('/api/ai-explainer', aiLimiter, async (req: Request, res: Response) => {
    const parsed = aiExplainerBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? 'Invalid request payload.',
      });
      return;
    }

    // CRITICAL SAFETY ORDER: Deterministic emergency detection MUST run before privacy blocking
    // so a distressed user typing "I am experiencing severe chest pain" always gets emergency guidance.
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

  // 404 handler for unknown API routes
  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe centralized error handler — never leaks stack traces or secrets
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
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
  });

  return app;
}
