import { detectEmergencyKeywords } from '../../src/engine/safetyEngine.js';
import type { AiExplainerResponse } from '../../src/types/assessment.js';

const STANDARD_DISCLAIMER =
  'General health education only — NOT a medical diagnosis, treatment plan, or prescription. Consult a licensed healthcare professional for personal medical advice.';

const PII_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'email address', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/ },
  { label: 'phone or ID number', regex: /\b(?:\+?\d[\d\s-]{8,}\d)\b/ },
  {
    label: 'personal identity or patient record',
    regex:
      /\b(my name is|i am \d{1,3} years? old|date of birth|dob\s*:|my patient|my prescription|my lab report|my mrn|aadhaar|ssn)\b/i,
  },
];

const PERSONAL_SYMPTOM_PATTERNS: RegExp[] = [
  /\b(i have been having|i am experiencing|my chest hurts|i feel dizzy|diagnose me|what disease do i have|prescribe me|prescribe something|can you prescribe|what dosage|recommended dosage|how many mg|how much .* should i take|should i stop taking|stop taking my)\b/i,
];

interface SyntheticTopicEntry {
  keywords: string[];
  answer: string;
  followUps: string[];
}

const FALLBACK_EDUCATIONAL_TOPICS: SyntheticTopicEntry[] = [
  {
    keywords: ['blood pressure', 'hypertension', 'systolic', 'diastolic'],
    answer:
      'Blood pressure measures the force of blood pushing against artery walls as the heart pumps. It is recorded as two numbers: systolic pressure (the top number, when the heart contracts) and diastolic pressure (the bottom number, when the heart rests between beats). Clinicians typically evaluate trends across multiple readings rather than a single measurement, and discuss lifestyle factors such as sodium intake, physical activity, sleep, and stress management during routine checkups.',
    followUps: [
      'How do clinicians typically monitor blood pressure over time?',
      'What questions can I ask a doctor about routine cardiovascular screening?',
    ],
  },
  {
    keywords: ['fever', 'temperature', 'hydration'],
    answer:
      'A fever is a temporary rise in body temperature that often occurs as part of the immune system’s response to an infection or inflammation. In general health education, clinicians focus not only on the thermometer number itself, but also on how long the fever lasts, overall comfort, hydration status, and whether any warning signs (such as breathing difficulty, stiff neck, confusion, or inability to keep fluids down) are present.',
    followUps: [
      'Why do clinicians ask about hydration during a fever?',
      'What details are helpful to write down before seeing a doctor?',
    ],
  },
  {
    keywords: ['doctor', 'consultation', 'appointment', 'prepare'],
    answer:
      'Preparing for a medical appointment helps you make the most of limited consultation time. Useful details to bring include: when symptoms started, how often they occur, what seems to trigger or relieve them, a list of current medications and allergies, and your top 2–3 questions written down in advance. MediSense AI’s Consultation Prep page can organize these notes into a printable PDF without storing them on a server.',
    followUps: [
      'What does a primary care doctor typically ask about symptom timelines?',
      'How is urgent care different from an emergency department?',
    ],
  },
  {
    keywords: ['urgent care', 'emergency', 'primary care', 'triage', 'categorized a general visit', 'self-care'],
    answer:
      'In plain terms, care categories help match symptoms to the right healthcare setting. Emergency care is for sudden, severe, or life-threatening signs. Urgent or prompt evaluation fits significant symptoms that should be seen within the same day or 24–48 hours. Routine primary care is appropriate for mild-to-moderate or longer-lasting symptoms, and self-care monitoring applies only when no warning rules were triggered—while still consulting a doctor if symptoms persist or worsen.',
    followUps: [
      'What warning signs should always go straight to emergency services?',
      'How can I prepare questions for a primary care visit?',
    ],
  },
];

export function checkPrivacyAndPersonalData(question: string): string | null {
  for (const pattern of PII_PATTERNS) {
    if (pattern.regex.test(question)) {
      return `For your privacy, please do not enter personal identifiers (${pattern.label}) into the AI Health Explainer. Use general educational questions or synthetic examples instead.`;
    }
  }
  for (const pattern of PERSONAL_SYMPTOM_PATTERNS) {
    if (pattern.test(question)) {
      return 'The AI Health Explainer is restricted to general educational concepts and cannot evaluate personal symptoms, diagnose conditions, or give medication dosage advice. Use the private session-only Symptom Assessment to organize your notes for a clinician.';
    }
  }
  return null;
}

function buildFallbackAnswer(question: string): AiExplainerResponse {
  const lower = question.toLowerCase();
  const matched = FALLBACK_EDUCATIONAL_TOPICS.find((topic) =>
    topic.keywords.some((kw) => lower.includes(kw))
  );

  if (matched) {
    return {
      answer: matched.answer,
      aiConfigured: false,
      mode: 'fallback',
      disclaimer: STANDARD_DISCLAIMER,
      suggestedFollowUps: matched.followUps,
    };
  }

  return {
    answer:
      'Live Gemini AI is currently disabled because no server-side GEMINI_API_KEY is configured. In offline educational mode, MediSense AI provides curated general health overviews (try asking about blood pressure, fever & hydration, choosing urgent vs. primary care, or preparing for a doctor visit) and live topic lookups in the MedlinePlus Health Library.',
    aiConfigured: false,
    mode: 'fallback',
    disclaimer: STANDARD_DISCLAIMER,
    suggestedFollowUps: [
      'How does blood pressure work?',
      'How is urgent care different from an emergency department?',
      'How can I prepare for a doctor consultation?',
    ],
  };
}

const GEMINI_SYSTEM_INSTRUCTION = [
  'You are MediSense AI Health Explainer, an educational healthcare literacy assistant.',
  'STRICT SAFETY RULES:',
  '1. Provide clear, plain-language general health education only.',
  '2. NEVER diagnose a disease, claim medical certainty, prescribe medications, recommend medication dosages, or advise stopping prescribed medication.',
  '3. NEVER invent citations, statistics, or medical studies.',
  '4. Clearly communicate uncertainty and encourage consulting a qualified healthcare professional for personal health concerns.',
  '5. Keep responses concise (3 to 5 sentences) and structured for readability.',
].join(' ');

export async function explainHealthConcept(
  question: string,
  fetchImpl: typeof fetch = fetch
): Promise<AiExplainerResponse> {
  // 1. Deterministic emergency check always runs FIRST and never waits for AI
  const emergencyMatches = detectEmergencyKeywords(question);
  if (emergencyMatches.length > 0) {
    const first = emergencyMatches[0]!;
    return {
      answer: `Emergency Warning Detected (${first.title}): ${first.reason} ${first.immediateAction} Please stop using this educational tool and contact your local emergency services immediately (e.g., 112 / 102 in India, 911 in the US/Canada, 999 in the UK).`,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      mode: 'emergency_redirect',
      emergencyDetected: true,
      disclaimer: 'Emergency safety guidance overrides all AI educational features.',
      suggestedFollowUps: [],
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildFallbackAnswer(question);
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: GEMINI_SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: question }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 350,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ...buildFallbackAnswer(question),
        aiConfigured: true,
      };
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!text) {
      return {
        ...buildFallbackAnswer(question),
        aiConfigured: true,
      };
    }

    return {
      answer: text,
      aiConfigured: true,
      mode: 'gemini',
      disclaimer: STANDARD_DISCLAIMER,
      suggestedFollowUps: [
        'What questions should I ask a doctor about this topic?',
        'How is this typically evaluated during a routine medical checkup?',
      ],
    };
  } catch {
    return {
      ...buildFallbackAnswer(question),
      aiConfigured: true,
    };
  } finally {
    clearTimeout(timeout);
  }
}
