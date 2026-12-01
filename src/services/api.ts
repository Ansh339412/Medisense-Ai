import { detectEmergencyKeywords } from '../engine/safetyEngine';
import type { AiExplainerResponse, MedlinePlusResponse } from '../types/assessment';

export interface HealthCheckResponse {
  status: string;
  service: string;
  aiConfigured: boolean;
  timestamp: string;
}

export async function fetchApiHealth(): Promise<HealthCheckResponse> {
  const response = await fetch('/api/health');
  const contentType = response.headers.get('content-type') ?? '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error('Static host mode (no backend API).');
  }
  return (await response.json()) as HealthCheckResponse;
}

export async function fetchMedlinePlusTopics(term: string): Promise<MedlinePlusResponse> {
  const cleanTerm = term.trim();
  try {
    const response = await fetch(`/api/medlineplus?term=${encodeURIComponent(cleanTerm)}`);
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    const data = (await response.json()) as MedlinePlusResponse & { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? 'Unable to search health topics right now.');
    }
    return data;
  } catch (err) {
    if (err instanceof Error && err.message !== 'STATIC_HOST_FALLBACK' && !err.message.includes('fetch')) {
      throw err;
    }
    return {
      query: cleanTerm,
      total: 0,
      source: 'MedlinePlus (U.S. National Library of Medicine, NIH)',
      attribution: 'Live API proxy requires a Node/Vercel backend; running in static host mode.',
      results: [],
      fallback: true,
      message:
        'Live MedlinePlus search requires the Node/Vercel API server and is unavailable on static GitHub Pages hosting. MediSense AI does not fabricate medical references — visit medlineplus.gov directly for verified NIH topics.',
    };
  }
}

export async function requestAiExplanation(question: string): Promise<AiExplainerResponse> {
  const trimmed = question.trim();

  // Deterministic emergency check works even on static hosts with zero backend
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
    const response = await fetch('/api/ai-explainer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: trimmed,
        syntheticDemo: true,
      }),
    });
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOST_FALLBACK');
    }
    const data = (await response.json()) as AiExplainerResponse & { error?: string };
    if (!response.ok) {
      throw new Error(data.error ?? 'Unable to process educational question.');
    }
    return data;
  } catch (err) {
    if (err instanceof Error && err.message !== 'STATIC_HOST_FALLBACK' && !err.message.includes('fetch')) {
      throw err;
    }
    return {
      answer:
        'MediSense AI is running in static offline educational mode (no server-side Gemini endpoint active). All core symptom structuring, deterministic emergency rules, consultation preparation, and local PDF export work fully in your browser without AI.',
      aiConfigured: false,
      mode: 'fallback',
      disclaimer:
        'General health education only — NOT a medical diagnosis, treatment plan, or prescription.',
      suggestedFollowUps: [],
    };
  }
}
