import type { AssessmentInput } from '../types/assessment';

export interface SyntheticScenario {
  id: 'routine-educational' | 'emergency-red-flag';
  badge: string;
  title: string;
  subtitle: string;
  fictionalNotice: string;
  input: AssessmentInput;
  demoVisitGoal?: string;
}

export const SYNTHETIC_ROUTINE_SCENARIO: SyntheticScenario = {
  id: 'routine-educational',
  badge: 'Synthetic Scenario A • Non-Emergency',
  title: 'Mild Tension Headache & Fatigue (3 Days)',
  subtitle: 'Demonstrates structured symptom intake, skipped/answered follow-ups, conservative care guidance, and clinician PDF export.',
  fictionalNotice: 'Fictional demonstration data only — does not represent a real patient.',
  demoVisitGoal:
    'Review 3-day mild headache and fatigue pattern and discuss whether routine checkup tests are appropriate (Synthetic Demo).',
  input: {
    countryCode: 'IN',
    ageRange: '30-44',
    mainSymptomId: 'headache',
    selectedSymptomIds: ['headache', 'fatigue'],
    customSymptomNotes:
      'Synthetic demo note: mild pressure across forehead after long screen sessions; no vision changes or sudden onset.',
    duration: '1-3-days',
    severity: 'mild',
    onset: 'gradual',
    followUpAnswers: {
      'neuro-red-flags': 'no',
      'meningeal-red-flags': 'no',
      'frequency-previous-episodes': 'occasional-prior',
      'medications-allergies': 'no',
      'pregnancy-screening': 'no',
      'daily-functioning': 'minimal',
      'symptom-progression': 'stable',
    },
  },
};

export const SYNTHETIC_EMERGENCY_SCENARIO: SyntheticScenario = {
  id: 'emergency-red-flag',
  badge: 'Synthetic Scenario B • Emergency Escalation',
  title: 'Sudden Severe Chest Pain & Breathing Difficulty',
  subtitle: 'Demonstrates immediate deterministic Safety Engine halt, exact triggered rule explanation, and India 112 / 102 escalation without waiting for AI.',
  fictionalNotice: 'Fictional demonstration data only — does not represent a real patient.',
  input: {
    countryCode: 'IN',
    ageRange: '45-64',
    mainSymptomId: 'severe-chest-pain',
    selectedSymptomIds: ['severe-chest-pain', 'severe-breathing-difficulty'],
    customSymptomNotes: 'Synthetic emergency demonstration input.',
    duration: 'less-than-24h',
    severity: 'severe',
    onset: 'sudden',
    followUpAnswers: {},
  },
};
