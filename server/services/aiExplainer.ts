import { detectEmergencyKeywords } from '../../src/engine/safetyEngine.js';
import type { AiExplainerResponse, EducationalSourceLink } from '../../src/types/assessment.js';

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

interface CuratedTopicEntry {
  keywords: string[];
  answer: string;
  sources: EducationalSourceLink[];
  followUps: string[];
}

const FALLBACK_EDUCATIONAL_TOPICS: CuratedTopicEntry[] = [
  {
    keywords: ['blood pressure', 'hypertension', 'systolic', 'diastolic'],
    answer:
      'Blood pressure measures the force of blood pushing against artery walls as the heart pumps. It is recorded as two numbers: systolic pressure (the top number, when the heart contracts) and diastolic pressure (the bottom number, when the heart rests between beats). Clinicians typically evaluate trends across multiple readings rather than a single measurement, and discuss lifestyle factors such as sodium intake, physical activity, sleep, and stress management during routine checkups.',
    sources: [
      {
        title: 'High Blood Pressure',
        url: 'https://medlineplus.gov/highbloodpressure.html',
        publisher: 'NIH MedlinePlus',
      },
      {
        title: 'Hypertension Fact Sheet',
        url: 'https://www.who.int/news-room/fact-sheets/detail/hypertension',
        publisher: 'WHO',
      },
    ],
    followUps: [
      'How do clinicians typically monitor blood pressure over time?',
      'What questions can I ask a doctor about routine cardiovascular screening?',
    ],
  },
  {
    keywords: ['fever', 'temperature', 'hydration'],
    answer:
      'A fever is a temporary rise in body temperature that often occurs as part of the immune system’s response to an infection or inflammation. Clinicians focus not only on the thermometer reading itself, but also on how long the fever lasts, overall comfort, hydration status, and whether any warning signs (such as breathing difficulty, stiff neck, confusion, or inability to keep fluids down) are present.',
    sources: [
      {
        title: 'Fever',
        url: 'https://medlineplus.gov/fever.html',
        publisher: 'NIH MedlinePlus',
      },
      {
        title: 'High Temperature (Fever) in Adults',
        url: 'https://www.nhs.uk/conditions/fever-in-adults/',
        publisher: 'NHS',
      },
    ],
    followUps: [
      'Why do clinicians ask about hydration during a fever?',
      'What details are helpful to write down before seeing a doctor?',
    ],
  },
  {
    keywords: ['doctor', 'consultation', 'appointment', 'prepare'],
    answer:
      'Preparing for a medical appointment helps make the most of consultation time. Useful details to bring include when symptoms started, how often they occur, what seems to trigger or relieve them, a list of current medications and allergies, and your top 2–3 questions written down in advance. MediSense AI’s Consultation Preparation page can organize these notes into a local PDF without storing them on a server.',
    sources: [
      {
        title: 'Talking With Your Doctor',
        url: 'https://medlineplus.gov/talkingwithyourdoctor.html',
        publisher: 'NIH MedlinePlus',
      },
    ],
    followUps: [
      'What does a primary care doctor typically ask about symptom timelines?',
      'How is urgent care different from an emergency department?',
    ],
  },
  {
    keywords: ['urgent care', 'emergency', 'primary care', 'triage', 'categorized a general visit', 'self-care'],
    answer:
      'Different healthcare settings serve different needs. Emergency departments handle life-threatening or sudden severe warning signs (such as chest pain, severe breathing trouble, or stroke signs). Urgent care clinics evaluate significant same-day issues that are not immediately life-threatening. Primary care clinics provide routine evaluation, preventive care, and ongoing condition management.',
    sources: [
      {
        title: 'Choosing a Doctor or Health Care Service',
        url: 'https://medlineplus.gov/choosingadoctororhealthcareservice.html',
        publisher: 'NIH MedlinePlus',
      },
      {
        title: 'Urgent and Emergency Care Services',
        url: 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/',
        publisher: 'NHS',
      },
    ],
    followUps: [
      'What warning signs should always go straight to emergency services?',
      'How can I prepare questions for a primary care visit?',
    ],
  },
];

export function checkPrivacyAndPersonalData(question: string): string | null {
  for (const pattern of PII_PATTERNS) {
    if (pattern.regex.test(question)) {
      return `For your privacy, please do not enter personal identifiers (${pattern.label}) into the Health Education Explainer. Ask general health literacy questions only.`;
    }
  }
  for (const pattern of PERSONAL_SYMPTOM_PATTERNS) {
    if (pattern.test(question)) {
      return 'The Health Education Explainer is restricted to general educational concepts and cannot evaluate personal symptoms, diagnose conditions, or give medication dosage advice. Use the private session-only Symptom Assessment to organize notes for a clinician.';
    }
  }
  return null;
}

function buildFallbackAnswer(
  question: string,
  providerUnavailable = false
): AiExplainerResponse {
  const lower = question.toLowerCase();
  const matched = FALLBACK_EDUCATIONAL_TOPICS.find((topic) =>
    topic.keywords.some((kw) => lower.includes(kw))
  );

  const status: AiExplainerResponse['providerStatus'] = providerUnavailable
    ? 'provider_unavailable_fallback'
    : 'curated_fallback';

  if (matched) {
    return {
      answer: matched.answer,
      aiConfigured: providerUnavailable,
      mode: 'fallback',
      providerStatus: status,
      sources: matched.sources,
      disclaimer: STANDARD_DISCLAIMER,
      suggestedFollowUps: matched.followUps,
    };
  }

  return {
    answer: providerUnavailable
      ? 'The external Gemini AI provider did not respond in time or returned an unusable response, so MediSense AI switched to its curated educational fallback. You can search verified NIH articles directly in the MedlinePlus Health Library.'
      : 'Live AI generation is currently disabled (no GEMINI_API_KEY configured). MediSense AI is showing curated educational guidance grounded in official public health references. Try asking about blood pressure, fever & hydration, care levels, or preparing for a doctor consultation, or search the NIH MedlinePlus Health Library.',
    aiConfigured: providerUnavailable,
    mode: 'fallback',
    providerStatus: status,
    sources: [
      {
        title: 'Health Topics',
        url: 'https://medlineplus.gov/healthtopics.html',
        publisher: 'NIH MedlinePlus',
      },
      {
        title: 'Health Topics',
        url: 'https://www.who.int/health-topics',
        publisher: 'WHO',
      },
    ],
    disclaimer: STANDARD_DISCLAIMER,
    suggestedFollowUps: [
      'How does blood pressure work?',
      'How is urgent care different from an emergency department?',
      'How can I prepare for a doctor consultation?',
    ],
  };
}

const GEMINI_SYSTEM_INSTRUCTION = [
  'You are MediSense AI Health Education Explainer, an educational healthcare literacy assistant.',
  'STRICT SAFETY RULES:',
  '1. Provide clear, plain-language general health education only.',
  '2. NEVER diagnose a disease, claim medical certainty, prescribe medications, recommend medication dosages, or advise stopping prescribed medication.',
  '3. NEVER invent citations, URLs, statistics, or medical studies.',
  '4. Clearly communicate uncertainty and encourage consulting a qualified healthcare professional for personal health concerns.',
  '5. Keep responses concise (3 to 5 sentences) and structured for readability.',
].join(' ');

export async function explainHealthConcept(
  question: string,
  fetchImpl: typeof fetch = fetch
): Promise<AiExplainerResponse> {
  const emergencyMatches = detectEmergencyKeywords(question);
  if (emergencyMatches.length > 0) {
    const first = emergencyMatches[0]!;
    return {
      answer: `Emergency Warning Detected (${first.title}): ${first.reason} ${first.immediateAction} Please stop using this educational tool and contact your local emergency services immediately (e.g., 112 / 102 in India, 911 in the US/Canada, 999 in the UK).`,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      mode: 'emergency_redirect',
      providerStatus: 'emergency_override',
      emergencyDetected: true,
      disclaimer: 'Emergency safety guidance overrides all AI educational features.',
      suggestedFollowUps: [],
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildFallbackAnswer(question, false);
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
      return buildFallbackAnswer(question, true);
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!text) {
      return buildFallbackAnswer(question, true);
    }

    return {
      answer: text,
      aiConfigured: true,
      mode: 'gemini',
      providerStatus: 'live_gemini',
      sources: [
        {
          title: 'Verify further on MedlinePlus Health Topics',
          url: 'https://medlineplus.gov/healthtopics.html',
          publisher: 'NIH MedlinePlus',
        },
      ],
      disclaimer: `${STANDARD_DISCLAIMER} AI-generated text is not clinically reviewed.`,
      suggestedFollowUps: [
        'What questions should I ask a doctor about this topic?',
        'How is this typically evaluated during a routine medical checkup?',
      ],
    };
  } catch {
    return buildFallbackAnswer(question, true);
  } finally {
    clearTimeout(timeout);
  }
}
