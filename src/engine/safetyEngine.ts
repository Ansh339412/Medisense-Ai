import {
  FOLLOW_UP_QUESTIONS,
  getRelevantFollowUpQuestions,
  isSafetyScreeningQuestion,
  SYMPTOM_CATALOG,
} from '../data/symptoms.js';
import type {
  AssessmentInput,
  CareLevel,
  EmergencyRule,
  FollowUpAnswerState,
  RuleTrigger,
  SafetyEvaluationResult,
  TriggeredWarningSign,
  UrgencyCategory,
} from '../types/assessment';

const RULE_ENGINE_VERSION = '2.0.0';
const DEFAULT_REVIEWER_STATUS = 'pending_clinical_approval' as const;

const VALID_SEVERITIES = new Set(['mild', 'moderate', 'severe', '']);
const VALID_DURATIONS = new Set([
  'less-than-24h',
  '1-3-days',
  '4-7-days',
  '1-4-weeks',
  'more-than-1-month',
  '',
]);
const VALID_ONSETS = new Set(['sudden', 'gradual', 'recurring', 'unsure', '']);
const KNOWN_SYMPTOM_IDS = new Set(SYMPTOM_CATALOG.map((s) => s.id));

/**
 * Deterministic Emergency Safety Rule Registry (v2.0.0).
 * Pathways are separated by clinical domain (Respiratory, Cardiovascular, Neurological,
 * Infectious, Toxicological, Trauma & Hemorrhage, Immunological, Mental Health).
 * All rules are marked pending_clinical_approval until formally reviewed by licensed clinicians.
 */
export const EMERGENCY_RULE_REGISTRY: EmergencyRule[] = [
  {
    id: 'emergency-breathing',
    title: 'Severe Breathing Difficulty',
    category: 'Airway & Breathing',
    clinicalCategory: 'Respiratory',
    reason:
      'Severe shortness of breath or inability to breathe comfortably at rest can indicate a life-threatening respiratory or cardiac emergency.',
    immediateAction:
      'Call emergency medical services immediately. Stay upright if comfortable and do not attempt to drive yourself.',
    triggerSymptomIds: ['severe-breathing-difficulty'],
    triggerSevereSymptomIds: ['mild-shortness-of-breath'],
    triggerKeywords: [
      'cannot breathe',
      "can't breathe",
      'cant breathe',
      "can't catch my breath",
      'cant catch my breath',
      'gasping for air',
      'severe shortness of breath',
      'shortness of breath at rest',
      'struggling to breathe',
      'difficulty breathing',
      'trouble breathing',
      'turning blue',
      'blue lips',
    ],
    exclusionConditions: [
      'Explicitly negated statements (e.g., "no difficulty breathing")',
      'Past historical episodes (e.g., "had trouble breathing years ago")',
      'Hypothetical or quoted educational questions',
    ],
    clinicalReference: 'WHO Basic Emergency Care / NHS 999 Breathing Red Flags (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-chest-pain',
    title: 'Severe or Persistent Chest Pain',
    category: 'Cardiovascular',
    clinicalCategory: 'Cardiovascular',
    reason:
      'Severe, crushing, or persistent chest pain or pressure may be a warning sign of an acute coronary syndrome or other urgent vascular condition.',
    immediateAction:
      'Call emergency medical services right away. Rest calmly while waiting for emergency responders.',
    triggerSymptomIds: ['severe-chest-pain'],
    triggerSevereSymptomIds: ['chest-discomfort-mild'],
    triggerKeywords: [
      'crushing chest pain',
      'severe chest pain',
      'chest pain spreading to arm',
      'chest pain radiating',
      'chest pain and sweating',
      'chest tightness and arm pain',
      'heart attack',
      'heavy pressure in chest',
    ],
    exclusionConditions: [
      'Explicitly negated statements (e.g., "no chest pain")',
      'Past historical cardiac events without current symptoms',
      'Hypothetical or quoted educational examples',
    ],
    clinicalReference: 'AHA / ESC Acute Chest Pain Red-Flag Guidance (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-stroke-neuro',
    title: 'Sudden Neurological / Stroke Warning Signs',
    category: 'Neurological (Stroke / Acute Deficit)',
    clinicalCategory: 'Neurological',
    reason:
      'Sudden facial drooping, one-sided weakness or numbness, sudden speech or vision difficulty, or a sudden thunderclap headache require immediate emergency neurological evaluation.',
    immediateAction:
      'Call emergency services immediately and note the exact time symptoms started.',
    triggerSymptomIds: ['facial-drooping', 'one-sided-weakness', 'sudden-speech-vision'],
    triggerKeywords: [
      'face drooping',
      'facial drooping',
      'slurred speech',
      'weakness on one side',
      'numbness on one side',
      'sudden vision loss',
      'sudden confusion',
      'cannot speak',
      "can't speak",
      'worst headache of my life',
      'thunderclap headache',
    ],
    exclusionConditions: [
      'Explicitly negated neurological deficits',
      'Historical resolved stroke without acute new deficits',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'FAST / BE-FAST Acute Stroke Recognition Guidance (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-seizure',
    title: 'Acute Seizure Activity',
    category: 'Neurological (Seizure)',
    clinicalCategory: 'Neurological',
    reason:
      'A new, prolonged, or active seizure requires urgent emergency medical evaluation to protect the airway and identify underlying causes.',
    immediateAction:
      'Call emergency medical services immediately. Keep the area clear of hazards and do not place anything in the person’s mouth.',
    triggerSymptomIds: [],
    triggerKeywords: ['having a seizure', 'active seizure', 'seizure right now', 'seizure', 'convulsions'],
    exclusionConditions: [
      'Historical seizure references (e.g., "had a seizure 5 years ago")',
      'Negated seizure statements (e.g., "no seizure")',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'ILAE / NICE Acute Seizure Emergency Guidance (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-meningeal-infection',
    title: 'Possible Acute CNS / Meningeal Infection Warning',
    category: 'Infectious (Meningeal Warning)',
    clinicalCategory: 'Infectious',
    reason:
      'Fever combined with a stiff neck, severe light sensitivity, or sudden confusion can be a warning sign of meningitis or another serious central nervous system infection.',
    immediateAction:
      'Seek immediate emergency medical evaluation. Do not wait for symptoms to resolve on their own.',
    triggerSymptomIds: [],
    triggerKeywords: ['stiff neck and fever', 'fever and stiff neck', 'stiff neck with fever', 'meningitis'],
    exclusionConditions: [
      'Negated stiff neck or fever statements',
      'Historical resolved infection',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'WHO / NICE Bacterial Meningitis Red-Flag Criteria (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-unconsciousness',
    title: 'Unconsciousness or Unresponsiveness',
    category: 'Consciousness & Circulation',
    clinicalCategory: 'Neurological',
    reason:
      'Loss of consciousness, unresponsiveness, or sudden collapse requires immediate emergency medical assessment.',
    immediateAction:
      'Call emergency medical services immediately. If someone with you is unresponsive, follow emergency dispatcher instructions.',
    triggerSymptomIds: ['unconsciousness'],
    triggerKeywords: [
      'unconscious',
      'unresponsive',
      'loss of consciousness',
      'passed out and not waking',
      'collapsed',
    ],
    exclusionConditions: [
      'Explicitly negated loss of consciousness (e.g., "no loss of consciousness")',
      'Historical fainting episodes without current unresponsiveness',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'ERC / AHA Basic Life Support Unresponsive Adult Protocol (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-bleeding',
    title: 'Severe Uncontrolled Bleeding',
    category: 'Trauma & Hemorrhage',
    clinicalCategory: 'Trauma & Hemorrhage',
    reason: 'Heavy or uncontrolled bleeding can rapidly become life-threatening.',
    immediateAction:
      'Call emergency medical services immediately and apply firm, continuous direct pressure with a clean cloth if safe to do so.',
    triggerSymptomIds: ['uncontrolled-bleeding'],
    triggerKeywords: [
      'uncontrolled bleeding',
      'bleeding heavily',
      "won't stop bleeding",
      'wont stop bleeding',
      'coughing up blood',
      'vomiting blood',
    ],
    exclusionConditions: [
      'Negated bleeding statements (e.g., "no bleeding")',
      'Historical resolved bleeding',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'WHO Basic Emergency Care Hemorrhage Control (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-anaphylaxis',
    title: 'Severe Allergic Reaction (Anaphylaxis Warning)',
    category: 'Immunological / Airway',
    clinicalCategory: 'Immunological',
    reason:
      'Swelling of the lips, tongue, or throat, or allergic reactions paired with breathing difficulty can rapidly block the airway.',
    immediateAction:
      'Call emergency medical services immediately. If a prescribed epinephrine auto-injector is available for the person, follow emergency medical instructions.',
    triggerSymptomIds: ['severe-allergic-reaction'],
    triggerKeywords: [
      'throat swelling',
      'tongue swelling',
      'lips swelling',
      'anaphylaxis',
      'severe allergic reaction',
      'throat closing',
    ],
    exclusionConditions: [
      'Negated airway swelling statements',
      'Past allergic reaction history without current acute symptoms',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'WAO / Resuscitation Council Anaphylaxis Guidelines (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-toxicology-overdose',
    title: 'Suspected Poisoning or Medication Overdose',
    category: 'Toxicological Emergency',
    clinicalCategory: 'Toxicological',
    reason:
      'Suspected poisoning or taking more than a safe dose of a medication or substance can cause rapid organ, respiratory, or neurological harm.',
    immediateAction:
      'Call emergency medical services or your regional poison control service immediately. Keep the medication or substance container nearby to show responders.',
    triggerSymptomIds: [],
    triggerKeywords: [
      'overdose',
      'overdosed',
      'took too many pills',
      'swallowed poison',
      'accidental poisoning',
    ],
    exclusionConditions: [
      'Negated overdose statements (e.g., "no overdose")',
      'Historical events without current ingestion',
      'Hypothetical or quoted statements',
    ],
    clinicalReference: 'WHO / National Poisons Information Centre Emergency Guidance (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
  {
    id: 'emergency-crisis',
    title: 'Acute Self-Harm or Safety Crisis',
    category: 'Mental Health Crisis',
    clinicalCategory: 'Mental Health',
    reason:
      'Thoughts of harming yourself or immediate safety distress deserve immediate, compassionate emergency support.',
    immediateAction:
      'Contact emergency services (112 in India) or Tele-MANAS (14416) / your local crisis helpline right now, or reach out to a trusted person nearby to stay with you.',
    triggerSymptomIds: [],
    triggerKeywords: ['kill myself', 'want to die', 'suicidal', 'end my life', 'self harm'],
    exclusionConditions: [
      'Explicitly negated self-harm statements (e.g., "not suicidal", "no self harm")',
      'Hypothetical or quoted academic discussion',
    ],
    clinicalReference: 'Tele-MANAS (MoHFW India) / WHO Suicide Prevention Guidance (Prototype reference)',
    reviewerStatus: DEFAULT_REVIEWER_STATUS,
    version: RULE_ENGINE_VERSION,
  },
];

const CARE_LEVEL_RANK: Record<CareLevel, number> = {
  self_care_monitoring: 0,
  routine_primary_care: 1,
  prompt_medical_evaluation: 2,
  urgent_care: 3,
  emergency: 4,
};

const CARE_LEVEL_COPY: Record<CareLevel, { title: string; summary: string }> = {
  emergency: {
    title: 'Emergency — Seek Immediate Emergency Care',
    summary:
      'One or more predefined emergency warning signs were reported. Stop using this tool and contact emergency medical services immediately.',
  },
  urgent_care: {
    title: 'Urgent — Obtain Same-Day Medical Evaluation',
    summary:
      'Reported symptoms, intensity, or follow-up answers indicate that prompt same-day evaluation by a licensed clinician or urgent care clinic is advisable.',
  },
  prompt_medical_evaluation: {
    title: 'Urgent — Prompt Clinical Evaluation (Within 24–48 Hours)',
    summary:
      'Arrange an appointment with a doctor, primary care clinic, or licensed telehealth clinician within 1–2 days, or sooner if symptoms worsen.',
  },
  routine_primary_care: {
    title: 'Routine — Arrange a Non-Emergency Consultation',
    summary:
      'Scheduling a routine visit with a primary care doctor can help clarify the cause of your symptoms and discuss appropriate next steps.',
  },
  self_care_monitoring: {
    title: 'Self-Care Information — Monitor & Consult if Persistent',
    summary:
      'All relevant safety screening questions were answered and no predefined emergency or elevated-urgency rules were triggered. Monitor symptoms closely and consult a clinician if they persist, worsen, or concern you.',
  },
};

export function mapCareLevelToUrgencyCategory(careLevel: CareLevel): UrgencyCategory {
  if (careLevel === 'emergency') return 'emergency';
  if (careLevel === 'urgent_care' || careLevel === 'prompt_medical_evaluation') return 'urgent';
  if (careLevel === 'routine_primary_care') return 'routine';
  return 'self-care';
}

function elevateCareLevel(current: CareLevel, candidate: CareLevel): CareLevel {
  return CARE_LEVEL_RANK[candidate] > CARE_LEVEL_RANK[current] ? candidate : current;
}

const NEGATION_PATTERN =
  /\b(no|not|never|without|denies|denied|none|free of|ruled out|don't have|do not have|doesn't have|does not have|haven't had|have not had)\b/;

const HISTORICAL_PATTERN =
  /\b(\d+\s+(years?|months?|weeks?)\s+ago|last year|in the past|history of|previously had|used to have|childhood|years back|resolved|recovered from)\b/;

const HYPOTHETICAL_PATTERN =
  /\b(what if|suppose|hypothetically|in case|for example|e\.g\.|could someone|if someone|asking about|read about|wondering about)\b/;

const CURRENT_OVERRIDE_PATTERN = /\b(right now|currently|today|just started|happening now|at the moment)\b/;

export interface KeywordAnalysisResult {
  matches: TriggeredWarningSign[];
  suppressedNotes: string[];
}

/**
 * Contextual free-text emergency keyword detector (supplementary to structured questions).
 * Distinguishes negated, historical, hypothetical, and quoted mentions from active symptoms.
 */
export function analyzeEmergencyKeywords(text: string): KeywordAnalysisResult {
  const raw = (text ?? '').trim();
  if (!raw) return { matches: [], suppressedNotes: [] };

  const matches: TriggeredWarningSign[] = [];
  const suppressedNotes: string[] = [];
  const matchedRuleIds = new Set<string>();

  // Remove quoted example spans so quoted phrases like 'asked about "chest pain"' are not treated as active symptoms
  const withoutQuotes = raw.replace(/["'“”‘’][^"'“”‘’]{1,80}["'“”‘’]/g, ' ');
  if (withoutQuotes !== raw) {
    const quotedNormalized = raw.toLowerCase();
    for (const rule of EMERGENCY_RULE_REGISTRY) {
      const kw = rule.triggerKeywords.find(
        (k) => quotedNormalized.includes(k) && !withoutQuotes.toLowerCase().includes(k)
      );
      if (kw) {
        suppressedNotes.push(
          `Quoted reference "${kw}" was not treated as an active emergency symptom.`
        );
      }
    }
  }

  // Split into clauses so negation in one clause ("no fever, but crushing chest pain") does not suppress another clause
  const clauses = withoutQuotes
    .toLowerCase()
    .split(/(?:[.;!?\n]+|\bbut\b|\bhowever\b|\balthough\b|,)/)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    for (const rule of EMERGENCY_RULE_REGISTRY) {
      if (matchedRuleIds.has(rule.id)) continue;

      const matchedKeyword = rule.triggerKeywords.find((kw) => clause.includes(kw));
      if (!matchedKeyword) continue;

      const kwIndex = clause.indexOf(matchedKeyword);
      const preceding = clause.slice(Math.max(0, kwIndex - 48), kwIndex);
      const hasCurrentMarker = CURRENT_OVERRIDE_PATTERN.test(clause);

      if (NEGATION_PATTERN.test(preceding)) {
        suppressedNotes.push(
          `Negated mention of "${matchedKeyword}" was not treated as an active emergency trigger.`
        );
        continue;
      }

      if (HISTORICAL_PATTERN.test(clause) && !hasCurrentMarker) {
        suppressedNotes.push(
          `Historical reference to "${matchedKeyword}" was not treated as an active emergency trigger.`
        );
        continue;
      }

      if (HYPOTHETICAL_PATTERN.test(clause) && !hasCurrentMarker) {
        suppressedNotes.push(
          `Hypothetical question referencing "${matchedKeyword}" was not treated as an active emergency trigger.`
        );
        continue;
      }

      matchedRuleIds.add(rule.id);
      matches.push({
        ruleId: rule.id,
        title: rule.title,
        clinicalCategory: rule.clinicalCategory,
        reason: rule.reason,
        immediateAction: rule.immediateAction,
        matchedInput: `Reported active text matched supplementary warning phrase: "${matchedKeyword}"`,
        reviewerStatus: rule.reviewerStatus,
        version: rule.version,
      });
    }
  }

  return { matches, suppressedNotes };
}

/**
 * Convenience wrapper returning active emergency keyword matches.
 */
export function detectEmergencyKeywords(text: string): TriggeredWarningSign[] {
  return analyzeEmergencyKeywords(text).matches;
}

/**
 * Deterministic safety and care-guidance evaluation.
 * - Tracks answered, explicitly skipped, and unanswered safety-critical questions separately.
 * - Never classifies an assessment as reassuring when any relevant safety question is unanswered or skipped.
 * - Always preserves the most urgent triggered rule.
 */
export function evaluateAssessment(input: AssessmentInput): SafetyEvaluationResult {
  const inputWarnings: string[] = [];
  const triggeredRules: RuleTrigger[] = [];

  const rawSelected = Array.isArray(input.selectedSymptomIds) ? input.selectedSymptomIds : [];
  const rawMain = typeof input.mainSymptomId === 'string' ? input.mainSymptomId : '';
  const rawNotes = typeof input.customSymptomNotes === 'string' ? input.customSymptomNotes : '';
  const rawFollowUps =
    input.followUpAnswers && typeof input.followUpAnswers === 'object' ? input.followUpAnswers : {};

  if (!VALID_SEVERITIES.has(input.severity)) {
    inputWarnings.push(`Unrecognized severity value "${String(input.severity)}" was ignored.`);
  }
  if (!VALID_DURATIONS.has(input.duration)) {
    inputWarnings.push(`Unrecognized duration value "${String(input.duration)}" was ignored.`);
  }
  if (!VALID_ONSETS.has(input.onset)) {
    inputWarnings.push(`Unrecognized onset value "${String(input.onset)}" was ignored.`);
  }

  const allRawIds = [rawMain, ...rawSelected].filter(Boolean);
  const validIds: string[] = [];
  for (const id of allRawIds) {
    if (KNOWN_SYMPTOM_IDS.has(id)) {
      validIds.push(id);
    } else {
      inputWarnings.push(`Unrecognized symptom identifier "${id}" was not matched to a catalog rule.`);
    }
  }

  if (validIds.length === 0 && !rawNotes.trim()) {
    inputWarnings.push('No symptoms or symptom notes were provided for evaluation.');
  }

  const allSelectedIds = new Set<string>(validIds);
  const relevantQuestions = getRelevantFollowUpQuestions(Array.from(allSelectedIds), input.ageRange);
  const relevantQuestionIds = new Set(relevantQuestions.map((q) => q.id));
  const triggeredMap = new Map<string, TriggeredWarningSign>();

  const registerEmergency = (warning: TriggeredWarningSign, category: string) => {
    if (!triggeredMap.has(warning.ruleId)) {
      triggeredMap.set(warning.ruleId, warning);
      triggeredRules.push({
        ruleId: warning.ruleId,
        category,
        matchedInput: warning.matchedInput,
        explanation: warning.reason,
        careLevelImpact: 'emergency',
        reviewerStatus: warning.reviewerStatus,
        version: warning.version,
      });
    }
  };

  // 1. Check direct red-flag symptoms & severe high-risk symptoms (PRIMARY structured detection)
  for (const rule of EMERGENCY_RULE_REGISTRY) {
    for (const symptomId of rule.triggerSymptomIds) {
      if (allSelectedIds.has(symptomId)) {
        const symptom = SYMPTOM_CATALOG.find((s) => s.id === symptomId);
        registerEmergency(
          {
            ruleId: rule.id,
            title: rule.title,
            clinicalCategory: rule.clinicalCategory,
            reason: rule.reason,
            immediateAction: rule.immediateAction,
            matchedInput: `Selected symptom: ${symptom?.label ?? symptomId}`,
            reviewerStatus: rule.reviewerStatus,
            version: rule.version,
          },
          rule.category
        );
      }
    }

    if (input.severity === 'severe' && rule.triggerSevereSymptomIds) {
      for (const symptomId of rule.triggerSevereSymptomIds) {
        if (allSelectedIds.has(symptomId)) {
          const symptom = SYMPTOM_CATALOG.find((s) => s.id === symptomId);
          registerEmergency(
            {
              ruleId: rule.id,
              title: rule.title,
              clinicalCategory: rule.clinicalCategory,
              reason: rule.reason,
              immediateAction: rule.immediateAction,
              matchedInput: `Severe intensity reported with: ${symptom?.label ?? symptomId}`,
              reviewerStatus: rule.reviewerStatus,
              version: rule.version,
            },
            rule.category
          );
        }
      }
    }
  }

  // 2. Check ONLY relevant follow-up answers for emergency triggers (prevents stale answers from affecting results)
  for (const [questionId, answerValue] of Object.entries(rawFollowUps)) {
    if (!answerValue || answerValue === 'skipped') continue;
    const question = FOLLOW_UP_QUESTIONS.find((q) => q.id === questionId);
    const option = question?.options.find((o) => o.value === answerValue);
    if (!question || !option) {
      inputWarnings.push(`Unrecognized follow-up response for "${questionId}" was ignored.`);
      continue;
    }
    if (!relevantQuestionIds.has(questionId)) {
      inputWarnings.push(`Stale answer for irrelevant question "${questionId}" was excluded.`);
      continue;
    }
    if (option.triggersEmergencyRuleId) {
      const rule = EMERGENCY_RULE_REGISTRY.find((r) => r.id === option.triggersEmergencyRuleId);
      if (rule) {
        registerEmergency(
          {
            ruleId: rule.id,
            title: rule.title,
            clinicalCategory: rule.clinicalCategory,
            reason: rule.reason,
            immediateAction: rule.immediateAction,
            matchedInput: `Follow-up answer: "${option.label}"`,
            reviewerStatus: rule.reviewerStatus,
            version: rule.version,
          },
          rule.category
        );
      }
    }
  }

  // 3. Check custom symptom notes with contextual keyword safeguards (SUPPLEMENTARY)
  const keywordAnalysis = analyzeEmergencyKeywords(rawNotes);
  for (const kwMatch of keywordAnalysis.matches) {
    const rule = EMERGENCY_RULE_REGISTRY.find((r) => r.id === kwMatch.ruleId);
    registerEmergency(kwMatch, rule?.category ?? 'Emergency Warning');
  }

  // 3b. Deterministic sudden severe ("thunderclap") headache neurological red flag
  if (allSelectedIds.has('headache') && input.severity === 'severe' && input.onset === 'sudden') {
    const neuroRule = EMERGENCY_RULE_REGISTRY.find((r) => r.id === 'emergency-stroke-neuro');
    if (neuroRule) {
      registerEmergency(
        {
          ruleId: neuroRule.id,
          title: neuroRule.title,
          clinicalCategory: neuroRule.clinicalCategory,
          reason: neuroRule.reason,
          immediateAction: neuroRule.immediateAction,
          matchedInput: 'Sudden-onset severe headache reported',
          reviewerStatus: neuroRule.reviewerStatus,
          version: neuroRule.version,
        },
        neuroRule.category
      );
    }
  }

  const triggeredWarnings = Array.from(triggeredMap.values());
  const isEmergency = triggeredWarnings.length > 0;

  // 4. Track THREE distinct follow-up answer states: answered, skipped, unanswered
  const followUpAnswerStates: Record<string, FollowUpAnswerState> = {};
  const skippedSafetyQuestions: string[] = [];
  const unansweredSafetyQuestions: string[] = [];

  for (const q of relevantQuestions) {
    const rawAns = rawFollowUps[q.id];
    let state: FollowUpAnswerState;
    if (rawAns === 'skipped') {
      state = 'skipped';
    } else if (rawAns && q.options.some((o) => o.value === rawAns)) {
      state = 'answered';
    } else {
      state = 'unanswered';
    }
    followUpAnswerStates[q.id] = state;

    if (isSafetyScreeningQuestion(q)) {
      if (state === 'skipped') {
        skippedSafetyQuestions.push(q.question);
      } else if (state === 'unanswered') {
        unansweredSafetyQuestions.push(q.question);
      }
    }
  }

  let careLevel: CareLevel = isEmergency ? 'emergency' : 'self_care_monitoring';

  // Non-emergency conservative elevation (highest urgency always wins)
  if (!isEmergency) {
    if (unansweredSafetyQuestions.length > 0) {
      careLevel = elevateCareLevel(careLevel, 'routine_primary_care');
      triggeredRules.push({
        ruleId: 'rule-unanswered-safety-screening',
        category: 'Incomplete Screening (Unanswered)',
        matchedInput: `${unansweredSafetyQuestions.length} relevant safety-critical question(s) left unanswered`,
        explanation:
          'Unanswered safety-critical questions are never treated as negative responses. Reassuring self-care classification is withheld until screening is completed or a clinician evaluates you.',
        careLevelImpact: 'routine_primary_care',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }

    if (skippedSafetyQuestions.length > 0) {
      careLevel = elevateCareLevel(careLevel, 'routine_primary_care');
      triggeredRules.push({
        ruleId: 'rule-skipped-safety-screening',
        category: 'Incomplete Screening (Skipped)',
        matchedInput: `Explicitly skipped ${skippedSafetyQuestions.length} safety-critical question(s)`,
        explanation:
          'Because a safety screening question was skipped, reassuring self-care classification is withheld and clinical consultation is advised.',
        careLevelImpact: 'routine_primary_care',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }

    if (input.severity === 'severe') {
      careLevel = elevateCareLevel(careLevel, 'urgent_care');
      triggeredRules.push({
        ruleId: 'rule-severe-intensity',
        category: 'Symptom Severity',
        matchedInput: 'Reported severity: Severe',
        explanation: 'Severe symptom intensity warrants prompt same-day clinical evaluation.',
        careLevelImpact: 'urgent_care',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    } else if (input.severity === 'moderate') {
      careLevel = elevateCareLevel(careLevel, 'routine_primary_care');
      triggeredRules.push({
        ruleId: 'rule-moderate-intensity',
        category: 'Symptom Severity',
        matchedInput: 'Reported severity: Moderate',
        explanation: 'Moderate symptoms limiting daily activities benefit from a primary care review.',
        careLevelImpact: 'routine_primary_care',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }

    if (input.duration === 'more-than-1-month' || input.duration === '1-4-weeks') {
      careLevel = elevateCareLevel(careLevel, 'routine_primary_care');
      triggeredRules.push({
        ruleId: 'rule-persistent-duration',
        category: 'Symptom Duration',
        matchedInput: `Reported duration: ${input.duration}`,
        explanation: 'Symptoms lasting longer than one week should be evaluated by a clinician.',
        careLevelImpact: 'routine_primary_care',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }

    if (input.onset === 'sudden' && (input.severity === 'moderate' || input.severity === 'severe')) {
      careLevel = elevateCareLevel(careLevel, 'prompt_medical_evaluation');
      triggeredRules.push({
        ruleId: 'rule-sudden-onset-elevated',
        category: 'Symptom Onset',
        matchedInput: `Sudden onset with ${input.severity} intensity`,
        explanation: 'Sudden onset paired with moderate or severe symptoms warrants prompt evaluation.',
        careLevelImpact: 'prompt_medical_evaluation',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }

    if (
      (input.ageRange === 'under-18' || input.ageRange === '65-plus') &&
      (allSelectedIds.has('fever') || allSelectedIds.size >= 3)
    ) {
      careLevel = elevateCareLevel(careLevel, 'prompt_medical_evaluation');
      triggeredRules.push({
        ruleId: 'rule-age-group-caution',
        category: 'Age Caution',
        matchedInput: `Age range (${input.ageRange}) with fever or multiple symptoms`,
        explanation:
          'Younger and older age groups merit earlier professional evaluation when fever or multiple symptoms occur.',
        careLevelImpact: 'prompt_medical_evaluation',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }

    // Apply relevant follow-up care-level elevations
    for (const [questionId, answerValue] of Object.entries(rawFollowUps)) {
      if (!answerValue || answerValue === 'skipped' || !relevantQuestionIds.has(questionId)) {
        continue;
      }
      const question = FOLLOW_UP_QUESTIONS.find((q) => q.id === questionId);
      const option = question?.options.find((o) => o.value === answerValue);
      if (option?.elevatesCareLevel) {
        careLevel = elevateCareLevel(careLevel, option.elevatesCareLevel);
        triggeredRules.push({
          ruleId: `rule-followup-${questionId}`,
          category: 'Follow-Up Response',
          matchedInput: `Answer: "${option.label}"`,
          explanation: `Follow-up response indicated elevated care need (${option.elevatesCareLevel.replace(/_/g, ' ')}).`,
          careLevelImpact: option.elevatesCareLevel,
          reviewerStatus: DEFAULT_REVIEWER_STATUS,
          version: RULE_ENGINE_VERSION,
        });
      }
    }

    if (triggeredRules.length === 0) {
      triggeredRules.push({
        ruleId: 'rule-baseline-no-red-flags',
        category: 'Baseline Check',
        matchedInput: 'All relevant safety checks answered; no warning or elevation rules matched',
        explanation:
          'Reported inputs did not trigger predefined warning or elevation rules. This is not a guarantee of safety; monitor closely and consult a clinician if symptoms persist or worsen.',
        careLevelImpact: 'self_care_monitoring',
        reviewerStatus: DEFAULT_REVIEWER_STATUS,
        version: RULE_ENGINE_VERSION,
      });
    }
  }

  // 5. Gather educational categories of possible causes (strictly non-diagnostic)
  const categorySet = new Set<string>();
  for (const id of allSelectedIds) {
    const symptom = SYMPTOM_CATALOG.find((s) => s.id === id);
    if (symptom && !symptom.isRedFlag) {
      symptom.educationalCategories.forEach((cat) => categorySet.add(cat));
    }
  }

  // 6. Generate tailored clinician questions
  const mainSymptomLabel =
    SYMPTOM_CATALOG.find((s) => s.id === rawMain)?.label ?? 'my current symptoms';
  const clinicianQuestions: string[] = [
    `What could be causing ${mainSymptomLabel.toLowerCase()} given how long it has lasted?`,
    'Are there any specific examinations or tests you recommend to evaluate this?',
    'What warning signs should prompt me to seek urgent or emergency medical care?',
    'What safe self-care steps or follow-up timeline do you recommend?',
  ];

  if (allSelectedIds.size > 1) {
    clinicianQuestions.push(
      'Could the different symptoms I am experiencing be related to one another?'
    );
  }

  const safetyReminders = [
    'This summary is an informational prototype for consultation preparation and is NOT a medical diagnosis.',
    'All safety rules are pending formal clinical approval by qualified healthcare professionals.',
    'The absence of listed emergency warning signs does not guarantee that a condition is harmless.',
    'Seek immediate emergency care if new severe symptoms develop or if you feel rapidly worse.',
    'Never stop or change prescribed medications without speaking to a qualified healthcare professional.',
  ];

  const copy = CARE_LEVEL_COPY[careLevel];

  return {
    isEmergency,
    urgencyCategory: mapCareLevelToUrgencyCategory(careLevel),
    triggeredWarnings,
    triggeredRules,
    inputWarnings,
    contextualKeywordNotes: keywordAnalysis.suppressedNotes,
    careLevel,
    careLevelTitle: copy.title,
    careLevelSummary: copy.summary,
    educationalCauseCategories: Array.from(categorySet).slice(0, 6),
    clinicianQuestions,
    safetyReminders,
    skippedSafetyQuestions,
    unansweredSafetyQuestions,
    followUpAnswerStates,
    evaluatedAt: new Date().toISOString(),
  };
}
