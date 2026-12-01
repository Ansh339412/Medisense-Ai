import { FOLLOW_UP_QUESTIONS, getRelevantFollowUpQuestions, SYMPTOM_CATALOG } from '../data/symptoms';
import type {
  AssessmentInput,
  CareLevel,
  EmergencyRule,
  RuleTrigger,
  SafetyEvaluationResult,
  TriggeredWarningSign,
  UrgencyCategory,
} from '../types/assessment';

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
 * Deterministic Emergency Safety Rule Registry.
 * Runs synchronously with zero network or AI dependencies.
 */
export const EMERGENCY_RULE_REGISTRY: EmergencyRule[] = [
  {
    id: 'emergency-breathing',
    title: 'Severe Breathing Difficulty',
    category: 'Airway & Breathing',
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
  },
  {
    id: 'emergency-chest-pain',
    title: 'Severe or Persistent Chest Pain',
    category: 'Cardiovascular',
    reason:
      'Severe, crushing, or persistent chest pain or pressure may be a warning sign of a heart attack or other urgent vascular condition.',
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
  },
  {
    id: 'emergency-stroke-neuro',
    title: 'Sudden Neurological / Stroke Warning Signs',
    category: 'Neurological',
    reason:
      'Sudden facial drooping, one-sided weakness or numbness, sudden speech or vision difficulty, or a sudden thunderclap headache require immediate emergency stroke evaluation.',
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
      'stiff neck and fever',
      'cannot speak',
      "can't speak",
      'worst headache of my life',
      'thunderclap headache',
    ],
  },
  {
    id: 'emergency-unconsciousness',
    title: 'Unconsciousness or Unresponsiveness',
    category: 'Consciousness',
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
      'seizure',
    ],
  },
  {
    id: 'emergency-bleeding',
    title: 'Severe Uncontrolled Bleeding',
    category: 'Trauma & Hemorrhage',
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
  },
  {
    id: 'emergency-anaphylaxis',
    title: 'Severe Allergic Reaction (Anaphylaxis Warning)',
    category: 'Allergic / Airway',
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
  },
  {
    id: 'emergency-crisis',
    title: 'Acute Self-Harm or Safety Crisis',
    category: 'Mental Health Crisis',
    reason:
      'Thoughts of harming yourself or immediate safety distress deserve immediate, compassionate emergency support.',
    immediateAction:
      'Contact emergency services or your local crisis helpline right now, or reach out to a trusted person nearby to stay with you.',
    triggerSymptomIds: [],
    triggerKeywords: [
      'kill myself',
      'want to die',
      'suicidal',
      'end my life',
      'self harm',
      'overdose',
    ],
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
      'No predefined emergency or elevated-urgency rules were triggered by your selections. Monitor symptoms closely and seek professional evaluation if they persist, worsen, or concern you.',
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

/**
 * Checks free text against emergency warning keywords.
 * Used both in the symptom assessment and server-side AI safety pre-check.
 */
export function detectEmergencyKeywords(text: string): TriggeredWarningSign[] {
  const normalized = (text ?? '').toLowerCase().trim();
  if (!normalized) return [];

  const matches: TriggeredWarningSign[] = [];
  for (const rule of EMERGENCY_RULE_REGISTRY) {
    const matchedKeyword = rule.triggerKeywords.find((kw) => normalized.includes(kw));
    if (matchedKeyword) {
      matches.push({
        ruleId: rule.id,
        title: rule.title,
        reason: rule.reason,
        immediateAction: rule.immediateAction,
        matchedInput: `Reported text matched warning phrase: "${matchedKeyword}"`,
      });
    }
  }
  return matches;
}

/**
 * Deterministic safety and care-guidance evaluation.
 * Always preserves the most urgent triggered rule, handles invalid/missing inputs explicitly,
 * and never diagnoses diseases or outputs clinical probabilities.
 */
export function evaluateAssessment(input: AssessmentInput): SafetyEvaluationResult {
  const inputWarnings: string[] = [];
  const triggeredRules: RuleTrigger[] = [];

  const rawSelected = Array.isArray(input.selectedSymptomIds) ? input.selectedSymptomIds : [];
  const rawMain = typeof input.mainSymptomId === 'string' ? input.mainSymptomId : '';
  const rawNotes = typeof input.customSymptomNotes === 'string' ? input.customSymptomNotes : '';
  const rawFollowUps =
    input.followUpAnswers && typeof input.followUpAnswers === 'object' ? input.followUpAnswers : {};

  // Validate inputs explicitly rather than silently ignoring malformed values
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
      });
    }
  };

  // 1. Check direct red-flag symptoms & severe high-risk symptoms
  for (const rule of EMERGENCY_RULE_REGISTRY) {
    for (const symptomId of rule.triggerSymptomIds) {
      if (allSelectedIds.has(symptomId)) {
        const symptom = SYMPTOM_CATALOG.find((s) => s.id === symptomId);
        registerEmergency(
          {
            ruleId: rule.id,
            title: rule.title,
            reason: rule.reason,
            immediateAction: rule.immediateAction,
            matchedInput: `Selected symptom: ${symptom?.label ?? symptomId}`,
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
              reason: rule.reason,
              immediateAction: rule.immediateAction,
              matchedInput: `Severe intensity reported with: ${symptom?.label ?? symptomId}`,
            },
            rule.category
          );
        }
      }
    }
  }

  // 2. Check follow-up answers for emergency triggers
  for (const [questionId, answerValue] of Object.entries(rawFollowUps)) {
    if (!answerValue || answerValue === 'skipped') continue;
    const question = FOLLOW_UP_QUESTIONS.find((q) => q.id === questionId);
    const option = question?.options.find((o) => o.value === answerValue);
    if (!question || !option) {
      inputWarnings.push(`Unrecognized follow-up response for "${questionId}" was ignored.`);
      continue;
    }
    if (option.triggersEmergencyRuleId) {
      const rule = EMERGENCY_RULE_REGISTRY.find((r) => r.id === option.triggersEmergencyRuleId);
      if (rule) {
        registerEmergency(
          {
            ruleId: rule.id,
            title: rule.title,
            reason: rule.reason,
            immediateAction: rule.immediateAction,
            matchedInput: `Follow-up answer: "${option.label}"`,
          },
          rule.category
        );
      }
    }
  }

  // 3. Check custom symptom notes for emergency warning keywords
  for (const kwMatch of detectEmergencyKeywords(rawNotes)) {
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
          reason: neuroRule.reason,
          immediateAction: neuroRule.immediateAction,
          matchedInput: 'Sudden-onset severe headache reported',
        },
        neuroRule.category
      );
    }
  }

  const triggeredWarnings = Array.from(triggeredMap.values());
  const isEmergency = triggeredWarnings.length > 0;

  // 4. Determine conservative care level & detect skipped safety-screening questions
  let careLevel: CareLevel = isEmergency ? 'emergency' : 'self_care_monitoring';

  const relevantQuestions = getRelevantFollowUpQuestions(Array.from(allSelectedIds));
  const skippedSafetyQuestions: string[] = [];
  for (const q of relevantQuestions) {
    const isSafetyScreeningQuestion = q.options.some((opt) => Boolean(opt.triggersEmergencyRuleId));
    const answer = rawFollowUps[q.id];
    if (isSafetyScreeningQuestion && answer === 'skipped') {
      skippedSafetyQuestions.push(q.question);
    }
  }

  // Record deterministic non-emergency contributing rules (highest urgency always wins)
  if (!isEmergency) {
    if (skippedSafetyQuestions.length > 0) {
      careLevel = elevateCareLevel(careLevel, 'routine_primary_care');
      triggeredRules.push({
        ruleId: 'rule-skipped-safety-screening',
        category: 'Incomplete Screening',
        matchedInput: `Skipped ${skippedSafetyQuestions.length} safety follow-up question(s)`,
        explanation:
          'Because a safety screening question was skipped, the system avoids self-care reassurance and recommends consulting a clinician.',
        careLevelImpact: 'routine_primary_care',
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
      });
    } else if (input.severity === 'moderate') {
      careLevel = elevateCareLevel(careLevel, 'routine_primary_care');
      triggeredRules.push({
        ruleId: 'rule-moderate-intensity',
        category: 'Symptom Severity',
        matchedInput: 'Reported severity: Moderate',
        explanation: 'Moderate symptoms limiting daily activities benefit from a primary care review.',
        careLevelImpact: 'routine_primary_care',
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
      });
    }

    // Apply follow-up care-level elevations
    for (const [questionId, answerValue] of Object.entries(rawFollowUps)) {
      if (!answerValue || answerValue === 'skipped') continue;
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
        });
      }
    }

    if (triggeredRules.length === 0) {
      triggeredRules.push({
        ruleId: 'rule-baseline-no-red-flags',
        category: 'Baseline Check',
        matchedInput: 'No emergency or elevated-urgency rules matched reported inputs',
        explanation:
          'Reported inputs did not trigger predefined warning or elevation rules. This is not a guarantee of safety; monitor closely and consult a clinician if symptoms persist or worsen.',
        careLevelImpact: 'self_care_monitoring',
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
    careLevel,
    careLevelTitle: copy.title,
    careLevelSummary: copy.summary,
    educationalCauseCategories: Array.from(categorySet).slice(0, 6),
    clinicianQuestions,
    safetyReminders,
    skippedSafetyQuestions,
    evaluatedAt: new Date().toISOString(),
  };
}
