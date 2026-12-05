import { describe, expect, it } from 'vitest';
import { pruneIrrelevantFollowUpAnswers } from '../context/AssessmentContext';
import { getCountryConfig } from '../data/countries';
import {
  analyzeEmergencyKeywords,
  detectEmergencyKeywords,
  EMERGENCY_RULE_REGISTRY,
  evaluateAssessment,
} from './safetyEngine';
import type { AssessmentInput } from '../types/assessment';

function baseInput(overrides: Partial<AssessmentInput> = {}): AssessmentInput {
  return {
    countryCode: 'IN',
    ageRange: '30-44',
    mainSymptomId: '',
    selectedSymptomIds: [],
    customSymptomNotes: '',
    duration: '1-3-days',
    severity: 'mild',
    onset: 'gradual',
    followUpAnswers: {},
    ...overrides,
  };
}

describe('Deterministic Emergency Safety Engine', () => {
  it('contains all required emergency rule categories', () => {
    const ruleIds = EMERGENCY_RULE_REGISTRY.map((r) => r.id);
    expect(ruleIds).toContain('emergency-breathing');
    expect(ruleIds).toContain('emergency-chest-pain');
    expect(ruleIds).toContain('emergency-stroke-neuro');
    expect(ruleIds).toContain('emergency-unconsciousness');
    expect(ruleIds).toContain('emergency-bleeding');
    expect(ruleIds).toContain('emergency-anaphylaxis');
  });

  it('triggers emergency escalation for severe breathing difficulty', () => {
    const res = evaluateAssessment(
      baseInput({ selectedSymptomIds: ['severe-breathing-difficulty'], mainSymptomId: 'severe-breathing-difficulty' })
    );
    expect(res.isEmergency).toBe(true);
    expect(res.careLevel).toBe('emergency');
    expect(res.triggeredWarnings.some((w) => w.ruleId === 'emergency-breathing')).toBe(true);
  });

  it('triggers emergency escalation for severe or persistent chest pain', () => {
    const res = evaluateAssessment(
      baseInput({ selectedSymptomIds: ['severe-chest-pain'], mainSymptomId: 'severe-chest-pain' })
    );
    expect(res.isEmergency).toBe(true);
    expect(res.triggeredWarnings.some((w) => w.ruleId === 'emergency-chest-pain')).toBe(true);
  });

  it('triggers emergency escalation for all stroke warning signs', () => {
    for (const symptomId of ['facial-drooping', 'one-sided-weakness', 'sudden-speech-vision']) {
      const res = evaluateAssessment(baseInput({ selectedSymptomIds: [symptomId] }));
      expect(res.isEmergency).toBe(true);
      expect(res.triggeredWarnings.some((w) => w.ruleId === 'emergency-stroke-neuro')).toBe(true);
    }
  });

  it('triggers emergency escalation for unconsciousness, uncontrolled bleeding, and severe allergic reaction', () => {
    const cases: Array<[string, string]> = [
      ['unconsciousness', 'emergency-unconsciousness'],
      ['uncontrolled-bleeding', 'emergency-bleeding'],
      ['severe-allergic-reaction', 'emergency-anaphylaxis'],
    ];

    for (const [symptomId, expectedRule] of cases) {
      const res = evaluateAssessment(baseInput({ selectedSymptomIds: [symptomId] }));
      expect(res.isEmergency).toBe(true);
      expect(res.triggeredWarnings.some((w) => w.ruleId === expectedRule)).toBe(true);
    }
  });

  it('triggers emergency escalation via follow-up answers even if initial symptom was mild', () => {
    const res = evaluateAssessment(
      baseInput({
        selectedSymptomIds: ['cough'],
        severity: 'mild',
        followUpAnswers: { 'breathing-at-rest': 'yes-severe' },
      })
    );
    expect(res.isEmergency).toBe(true);
    expect(res.triggeredWarnings.some((w) => w.ruleId === 'emergency-breathing')).toBe(true);
  });

  it('triggers emergency escalation via free-text warning keywords synchronously without AI', () => {
    const matches = detectEmergencyKeywords('Sudden slurred speech and face drooping');
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0]?.ruleId).toBe('emergency-stroke-neuro');

    const res = evaluateAssessment(
      baseInput({
        selectedSymptomIds: ['headache'],
        customSymptomNotes: 'Having crushing chest pain right now',
      })
    );
    expect(res.isEmergency).toBe(true);
    expect(res.triggeredWarnings.some((w) => w.ruleId === 'emergency-chest-pain')).toBe(true);
  });

  it('does NOT falsely label ordinary mild symptoms as emergencies', () => {
    const res = evaluateAssessment(
      baseInput({
        mainSymptomId: 'nasal-congestion',
        selectedSymptomIds: ['nasal-congestion', 'sore-throat'],
        severity: 'mild',
        duration: '1-3-days',
        followUpAnswers: {
          'breathing-at-rest': 'no',
          'daily-functioning': 'minimal',
          'symptom-progression': 'stable',
        },
      })
    );
    expect(res.isEmergency).toBe(false);
    expect(res.triggeredWarnings).toHaveLength(0);
    expect(res.careLevel).toBe('self_care_monitoring');
  });

  it('handles skipped and incomplete follow-up answers safely', () => {
    const res = evaluateAssessment(
      baseInput({
        mainSymptomId: 'fever',
        selectedSymptomIds: ['fever', 'fatigue', 'cough'],
        ageRange: '65-plus',
        severity: 'moderate',
        followUpAnswers: {
          'breathing-at-rest': 'skipped',
          'hydration-fluids': 'skipped',
        },
      })
    );
    expect(res.isEmergency).toBe(false);
    expect(res.careLevel).toBe('prompt_medical_evaluation');
    expect(res.safetyReminders.some((r) => r.includes('NOT a medical diagnosis'))).toBe(true);
  });

  it('triggers emergency escalation for sudden-onset severe headache (thunderclap red flag)', () => {
    const res = evaluateAssessment(
      baseInput({
        mainSymptomId: 'headache',
        selectedSymptomIds: ['headache'],
        severity: 'severe',
        onset: 'sudden',
      })
    );
    expect(res.isEmergency).toBe(true);
    expect(res.triggeredWarnings.some((w) => w.ruleId === 'emergency-stroke-neuro')).toBe(true);
  });

  it('flags skipped safety-screening questions and conservatively elevates care level', () => {
    const res = evaluateAssessment(
      baseInput({
        mainSymptomId: 'chest-discomfort-mild',
        selectedSymptomIds: ['chest-discomfort-mild'],
        severity: 'mild',
        followUpAnswers: {
          'chest-pain-characteristics': 'skipped',
        },
      })
    );
    expect(res.isEmergency).toBe(false);
    expect(res.skippedSafetyQuestions.length).toBeGreaterThan(0);
    expect(res.careLevel).toBe('routine_primary_care');
  });

  it('catches expanded acute cardiac, respiratory, infectious, seizure, and toxicological pathways', () => {
    expect(detectEmergencyKeywords('chest pain and sweating')[0]?.ruleId).toBe('emergency-chest-pain');
    expect(detectEmergencyKeywords("can't catch my breath")[0]?.ruleId).toBe('emergency-breathing');
    expect(detectEmergencyKeywords('stiff neck and fever')[0]?.ruleId).toBe(
      'emergency-meningeal-infection'
    );
    expect(detectEmergencyKeywords('having a seizure right now')[0]?.ruleId).toBe(
      'emergency-seizure'
    );
    expect(detectEmergencyKeywords('accidental overdose of pills')[0]?.ruleId).toBe(
      'emergency-toxicology-overdose'
    );
    expect(
      EMERGENCY_RULE_REGISTRY.every((r) => r.reviewerStatus === 'pending_clinical_approval')
    ).toBe(true);
  });

  it('does NOT trigger emergency on negated, historical, hypothetical, or quoted keyword mentions', () => {
    const negated = analyzeEmergencyKeywords('No severe chest pain and denies difficulty breathing');
    expect(negated.matches).toHaveLength(0);
    expect(negated.suppressedNotes.length).toBeGreaterThanOrEqual(2);

    const historical = analyzeEmergencyKeywords('Had a seizure 5 years ago, history of heart attack');
    expect(historical.matches).toHaveLength(0);

    const hypothetical = analyzeEmergencyKeywords('What if someone has crushing chest pain?');
    expect(hypothetical.matches).toHaveLength(0);

    const quoted = analyzeEmergencyKeywords('My friend asked about "slurred speech" today');
    expect(quoted.matches).toHaveLength(0);

    // Clause-level safety: negation in first clause must NOT suppress active emergency in second clause
    const mixed = analyzeEmergencyKeywords('No fever, but having crushing chest pain right now');
    expect(mixed.matches).toHaveLength(1);
    expect(mixed.matches[0]?.ruleId).toBe('emergency-chest-pain');
  });

  it('never classifies unanswered safety-critical questions as reassuring self-care', () => {
    const res = evaluateAssessment(
      baseInput({
        mainSymptomId: 'headache',
        selectedSymptomIds: ['headache'],
        severity: 'mild',
        followUpAnswers: {}, // neuro-red-flags and meningeal-red-flags left UNANSWERED
      })
    );
    expect(res.isEmergency).toBe(false);
    expect(res.careLevel).toBe('routine_primary_care');
    expect(res.unansweredSafetyQuestions.length).toBeGreaterThanOrEqual(2);
    expect(res.followUpAnswerStates['neuro-red-flags']).toBe('unanswered');
    expect(res.triggeredRules.some((r) => r.ruleId === 'rule-unanswered-safety-screening')).toBe(
      true
    );
  });

  it('prunes stale conditional follow-up answers when symptoms are removed while preserving global answers', () => {
    const pruned = pruneIrrelevantFollowUpAnswers(
      {
        'chest-pain-characteristics': 'yes-severe',
        'allergy-swelling': 'yes-airway',
        'daily-functioning': 'minimal',
      },
      ['nasal-congestion'],
      '30-44'
    );
    expect(pruned['chest-pain-characteristics']).toBeUndefined();
    expect(pruned['allergy-swelling']).toBeUndefined();
    expect(pruned['daily-functioning']).toBe('minimal');

    // Engine also excludes any stale answer even if passed directly
    const evalRes = evaluateAssessment(
      baseInput({
        mainSymptomId: 'nasal-congestion',
        selectedSymptomIds: ['nasal-congestion'],
        severity: 'mild',
        followUpAnswers: {
          'chest-pain-characteristics': 'yes-severe',
          'daily-functioning': 'minimal',
        },
      })
    );
    expect(evalRes.isEmergency).toBe(false);
    expect(evalRes.inputWarnings.some((w) => w.includes('Stale answer'))).toBe(true);
  });

  it('preserves ALL simultaneous emergency triggers and resolves conflicting signals to the most urgent level', () => {
    const res = evaluateAssessment(
      baseInput({
        selectedSymptomIds: ['severe-chest-pain', 'facial-drooping', 'nasal-congestion'],
        severity: 'mild',
        followUpAnswers: { 'daily-functioning': 'minimal' },
      })
    );
    expect(res.isEmergency).toBe(true);
    expect(res.urgencyCategory).toBe('emergency');
    expect(res.careLevel).toBe('emergency');
    const ids = res.triggeredRules.map((r) => r.ruleId);
    expect(ids).toContain('emergency-chest-pain');
    expect(ids).toContain('emergency-stroke-neuro');
  });

  it('handles invalid and missing inputs explicitly with inputWarnings and zero crashes', () => {
    const res = evaluateAssessment({
      countryCode: 'IN',
      ageRange: '',
      mainSymptomId: 'non-existent-symptom',
      selectedSymptomIds: ['unknown-code-123'],
      customSymptomNotes: '',
      duration: 'invalid-duration' as AssessmentInput['duration'],
      severity: 'extreme' as AssessmentInput['severity'],
      onset: 'weird' as AssessmentInput['onset'],
      followUpAnswers: { 'unknown-q': 'unknown-a' },
    });
    expect(res.isEmergency).toBe(false);
    expect(res.inputWarnings.length).toBeGreaterThanOrEqual(4);
    expect(res.triggeredRules.some((r) => r.ruleId === 'rule-baseline-no-red-flags')).toBe(true);
  });

  it('provides accurate configurable emergency numbers for India and other countries', () => {
    const india = getCountryConfig('IN');
    expect(india.primaryEmergency.number).toBe('112');
    expect(india.secondaryContacts.some((c) => c.number === '102')).toBe(true);

    const us = getCountryConfig('US');
    expect(us.primaryEmergency.number).toBe('911');

    const uk = getCountryConfig('GB');
    expect(uk.primaryEmergency.number).toBe('999');
  });
});
