import { detectEmergencyKeywords } from '../engine/safetyEngine';
import type {
  AiExplainerResponse,
  HospitalSearchResponse,
  MedlinePlusResponse,
} from '../types/assessment';

export interface HealthCheckResponse {
  status: string;
  service: string;
  aiConfigured: boolean;
  aiKeyConfigured?: boolean;
  aiStatusNote?: string;
  hospitalProvider?: string;
  rateLimitStore?: string;
  timestamp: string;
}

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Resolves the configurable production API base URL.
 * - Local dev & same-origin Vercel production: '' (relative `/api/...`)
 * - External frontend hosting: set `VITE_API_BASE_URL=https://medisense-ai-two.vercel.app`
 */
export function getApiBaseUrl(): string {
  const raw = (import.meta.env?.VITE_API_BASE_URL ?? '').trim();
  if (!raw) return '';
  return raw.replace(/\/+$/, '');
}

export function buildApiUrl(path: string): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function isValidHealthResponse(data: unknown): data is HealthCheckResponse {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.status === 'string' &&
    typeof obj.aiConfigured === 'boolean' &&
    typeof obj.timestamp === 'string'
  );
}

function isValidAiResponse(data: unknown): data is AiExplainerResponse {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.answer === 'string' &&
    typeof obj.aiConfigured === 'boolean' &&
    (obj.mode === 'gemini' || obj.mode === 'fallback' || obj.mode === 'emergency_redirect') &&
    typeof obj.disclaimer === 'string'
  );
}

function isValidMedlineResponse(data: unknown): data is MedlinePlusResponse {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.query === 'string' &&
    typeof obj.source === 'string' &&
    Array.isArray(obj.results)
  );
}

function isValidHospitalResponse(data: unknown): data is HospitalSearchResponse {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.locationLabel === 'string' &&
    typeof obj.radiusKm === 'number' &&
    Array.isArray(obj.hospitals)
  );
}

export async function fetchApiHealth(): Promise<HealthCheckResponse> {
  const response = await fetchWithTimeout(buildApiUrl('/api/health'), {}, 6000);
  const contentType = response.headers.get('content-type') ?? '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error('Backend API unavailable (offline static host mode).');
  }
  const data: unknown = await response.json();
  if (!isValidHealthResponse(data)) {
    throw new Error('Unexpected API health response schema.');
  }
  return data;
}

export async function fetchMedlinePlusTopics(term: string): Promise<MedlinePlusResponse> {
  const cleanTerm = term.trim();
  try {
    const response = await fetchWithTimeout(
      buildApiUrl(`/api/medlineplus?term=${encodeURIComponent(cleanTerm)}`)
    );
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    const data: unknown = await response.json();
    if (!response.ok) {
      const errMsg =
        data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
          ? data.error
          : 'Unable to search health topics right now.';
      throw new Error(errMsg);
    }
    if (!isValidMedlineResponse(data)) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    return data;
  } catch (err) {
    if (
      err instanceof Error &&
      err.name !== 'AbortError' &&
      err.message !== 'STATIC_HOST_FALLBACK' &&
      !err.message.toLowerCase().includes('fetch') &&
      !err.message.toLowerCase().includes('network')
    ) {
      throw err;
    }
    return {
      query: cleanTerm,
      total: 0,
      source: 'MedlinePlus (U.S. National Library of Medicine, NIH)',
      attribution: 'Offline educational mode — backend API unreachable.',
      results: [],
      fallback: true,
      message:
        'Live MedlinePlus search requires the MediSense AI API server. MediSense AI never fabricates medical references — visit medlineplus.gov directly for verified NIH topics.',
    };
  }
}

export async function requestAiExplanation(question: string): Promise<AiExplainerResponse> {
  const trimmed = question.trim();

  // Deterministic emergency check works synchronously even when offline/static
  const emergencyMatches = detectEmergencyKeywords(trimmed);
  if (emergencyMatches.length > 0) {
    const first = emergencyMatches[0]!;
    return {
      answer: `Emergency Warning Detected (${first.title}): ${first.reason} ${first.immediateAction} Call 112 (ERSS) or 102 (National Ambulance Service) in India, or your local emergency number immediately.`,
      aiConfigured: false,
      mode: 'emergency_redirect',
      emergencyDetected: true,
      disclaimer: 'Emergency safety guidance overrides all AI educational features.',
      suggestedFollowUps: [],
    };
  }

  try {
    const response = await fetchWithTimeout(
      buildApiUrl('/api/ai-explainer'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          syntheticDemo: true,
        }),
      },
      12_000
    );
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    const data: unknown = await response.json();
    if (!response.ok) {
      const errMsg =
        data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
          ? data.error
          : 'Unable to process educational question.';
      throw new Error(errMsg);
    }
    if (!isValidAiResponse(data)) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    return data;
  } catch (err) {
    if (
      err instanceof Error &&
      err.name !== 'AbortError' &&
      err.message !== 'STATIC_HOST_FALLBACK' &&
      !err.message.toLowerCase().includes('fetch') &&
      !err.message.toLowerCase().includes('network')
    ) {
      throw err;
    }
    return {
      answer:
        'Offline Educational Mode: The backend AI service is currently unreachable or timed out. This is a static fallback notice — not a live AI response. All deterministic symptom checks, emergency safety rules, and local PDF consultation reports continue to work in your browser.',
      aiConfigured: false,
      mode: 'fallback',
      providerStatus: 'provider_unavailable_fallback',
      disclaimer:
        'Offline educational fallback — NOT a live AI response and NOT a medical diagnosis.',
      suggestedFollowUps: [],
    };
  }
}

export async function fetchNearbyHospitals(
  params: {
    location?: string;
    lat?: number;
    lng?: number;
    radiusKm: number;
    countryCode?: string;
  },
  externalSignal?: AbortSignal
): Promise<HospitalSearchResponse> {
  const qs = new URLSearchParams();
  if (params.location) qs.set('location', params.location.trim());
  if (typeof params.lat === 'number' && typeof params.lng === 'number') {
    // Minimize precision sent to backend (~110m accuracy) for location privacy
    qs.set('lat', String(Math.round(params.lat * 1000) / 1000));
    qs.set('lng', String(Math.round(params.lng * 1000) / 1000));
  }
  qs.set('radiusKm', String(params.radiusKm));
  if (params.countryCode && params.countryCode !== 'OTHER') {
    qs.set('countryCode', params.countryCode);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeout);
      throw new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(buildApiUrl(`/api/hospitals?${qs.toString()}`), {
      signal: controller.signal,
    });
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    const data: unknown = await response.json();
    if (!response.ok) {
      const errMsg =
        data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
          ? data.error
          : 'Unable to search nearby healthcare facilities right now.';
      throw new Error(errMsg);
    }
    if (!isValidHospitalResponse(data)) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    return data;
  } catch (err) {
    if (externalSignal?.aborted) {
      throw err;
    }
    if (
      err instanceof Error &&
      err.name !== 'AbortError' &&
      err.message !== 'STATIC_HOST_FALLBACK' &&
      !err.message.toLowerCase().includes('fetch') &&
      !err.message.toLowerCase().includes('network')
    ) {
      throw err;
    }
    const fallbackLabel = params.location?.trim() || 'Approximate detected location';
    return {
      locationLabel: fallbackLabel,
      resolvedLocation: { displayLabel: fallbackLabel, approximate: true },
      center:
        typeof params.lat === 'number' && typeof params.lng === 'number'
          ? { lat: params.lat, lng: params.lng }
          : null,
      radiusKm: params.radiusKm,
      provider: 'openstreetmap',
      sourceAttribution: 'Offline mode — hospital discovery API unreachable',
      retrievedAt: new Date().toISOString(),
      hospitals: [],
      fallback: true,
      message:
        'Nearby healthcare discovery is currently unavailable (backend unreachable or offline). MediSense AI never fabricates facility listings. In an emergency, call your local emergency number directly.',
    };
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}
