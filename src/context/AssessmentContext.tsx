import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_COUNTRY_CODE } from '../data/countries';
import { getRelevantFollowUpQuestions } from '../data/symptoms';
import { evaluateAssessment } from '../engine/safetyEngine';
import type {
  AgeRange,
  AssessmentInput,
  SafetyEvaluationResult,
} from '../types/assessment';

const INITIAL_ASSESSMENT: AssessmentInput = {
  countryCode: DEFAULT_COUNTRY_CODE,
  ageRange: '',
  mainSymptomId: '',
  selectedSymptomIds: [],
  customSymptomNotes: '',
  duration: '',
  severity: '',
  onset: '',
  followUpAnswers: {},
};

/**
 * Prunes followUpAnswers so only answers for questions relevant to the current
 * selectedSymptomIds and ageRange are retained. Preserves global answers where relevant.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function pruneIrrelevantFollowUpAnswers(
  followUpAnswers: Record<string, string>,
  selectedSymptomIds: string[],
  ageRange: AgeRange | ''
): Record<string, string> {
  const relevantIds = new Set(
    getRelevantFollowUpQuestions(selectedSymptomIds, ageRange).map((q) => q.id)
  );
  const pruned: Record<string, string> = {};
  for (const [qId, val] of Object.entries(followUpAnswers)) {
    if (relevantIds.has(qId)) {
      pruned[qId] = val;
    }
  }
  return pruned;
}

interface AssessmentContextValue {
  assessment: AssessmentInput;
  evaluation: SafetyEvaluationResult | null;
  isSyntheticDemoSession: boolean;
  updateAssessment: (partial: Partial<AssessmentInput>) => void;
  toggleSymptom: (symptomId: string) => void;
  setFollowUpAnswer: (questionId: string, value: string) => void;
  runEvaluation: (overrideInput?: AssessmentInput) => SafetyEvaluationResult;
  loadSyntheticScenario: (input: AssessmentInput, evaluateImmediately?: boolean) => SafetyEvaluationResult | null;
  resetSession: () => void;
  hasActiveData: boolean;
}

const AssessmentContext = createContext<AssessmentContextValue | null>(null);

export function AssessmentProvider({ children }: { children: React.ReactNode }) {
  // Strictly in-memory session-only state: NEVER persisted to localStorage, sessionStorage, or cookies.
  const [assessment, setAssessment] = useState<AssessmentInput>(INITIAL_ASSESSMENT);
  const [evaluation, setEvaluation] = useState<SafetyEvaluationResult | null>(null);
  const [isSyntheticDemoSession, setIsSyntheticDemoSession] = useState(false);

  const updateAssessment = useCallback((partial: Partial<AssessmentInput>) => {
    setAssessment((prev) => {
      const next: AssessmentInput = { ...prev, ...partial };
      // Prune conditional follow-up answers if symptoms or age range changed
      if (partial.selectedSymptomIds !== undefined || partial.ageRange !== undefined) {
        next.followUpAnswers = pruneIrrelevantFollowUpAnswers(
          next.followUpAnswers,
          next.selectedSymptomIds,
          next.ageRange
        );
      }
      setEvaluation((prevEval) => (prevEval ? evaluateAssessment(next) : null));
      return next;
    });
  }, []);

  const toggleSymptom = useCallback((symptomId: string) => {
    setAssessment((prev) => {
      const exists = prev.selectedSymptomIds.includes(symptomId);
      const nextSelected = exists
        ? prev.selectedSymptomIds.filter((id) => id !== symptomId)
        : [...prev.selectedSymptomIds, symptomId];

      const nextMain =
        !exists && !prev.mainSymptomId
          ? symptomId
          : exists && prev.mainSymptomId === symptomId
            ? (nextSelected[0] ?? '')
            : prev.mainSymptomId;

      const nextFollowUpAnswers = pruneIrrelevantFollowUpAnswers(
        prev.followUpAnswers,
        nextSelected,
        prev.ageRange
      );

      const nextAssessment: AssessmentInput = {
        ...prev,
        selectedSymptomIds: nextSelected,
        mainSymptomId: nextMain,
        followUpAnswers: nextFollowUpAnswers,
      };

      // Recalculate existing evaluation immediately so stale results never linger
      setEvaluation((prevEval) => (prevEval ? evaluateAssessment(nextAssessment) : null));

      return nextAssessment;
    });
  }, []);

  const setFollowUpAnswer = useCallback((questionId: string, value: string) => {
    setAssessment((prev) => {
      const next: AssessmentInput = {
        ...prev,
        followUpAnswers: {
          ...prev.followUpAnswers,
          [questionId]: value,
        },
      };
      setEvaluation((prevEval) => (prevEval ? evaluateAssessment(next) : null));
      return next;
    });
  }, []);

  const runEvaluation = useCallback(
    (overrideInput?: AssessmentInput) => {
      const target = overrideInput ?? assessment;
      const result = evaluateAssessment(target);
      setEvaluation(result);
      return result;
    },
    [assessment]
  );

  const loadSyntheticScenario = useCallback(
    (input: AssessmentInput, evaluateImmediately = false) => {
      const cleanedInput: AssessmentInput = {
        ...input,
        followUpAnswers: pruneIrrelevantFollowUpAnswers(
          input.followUpAnswers,
          input.selectedSymptomIds,
          input.ageRange
        ),
      };
      setAssessment(cleanedInput);
      setIsSyntheticDemoSession(true);
      if (evaluateImmediately) {
        const result = evaluateAssessment(cleanedInput);
        setEvaluation(result);
        return result;
      }
      setEvaluation(null);
      return null;
    },
    []
  );

  const resetSession = useCallback(() => {
    setAssessment((prev) => ({
      ...INITIAL_ASSESSMENT,
      countryCode: prev.countryCode,
    }));
    setEvaluation(null);
    setIsSyntheticDemoSession(false);
  }, []);

  const hasActiveData = useMemo(() => {
    return (
      assessment.selectedSymptomIds.length > 0 ||
      Boolean(assessment.mainSymptomId) ||
      Boolean(assessment.customSymptomNotes.trim()) ||
      evaluation !== null ||
      isSyntheticDemoSession
    );
  }, [assessment, evaluation, isSyntheticDemoSession]);

  const value = useMemo<AssessmentContextValue>(
    () => ({
      assessment,
      evaluation,
      isSyntheticDemoSession,
      updateAssessment,
      toggleSymptom,
      setFollowUpAnswer,
      runEvaluation,
      loadSyntheticScenario,
      resetSession,
      hasActiveData,
    }),
    [
      assessment,
      evaluation,
      isSyntheticDemoSession,
      updateAssessment,
      toggleSymptom,
      setFollowUpAnswer,
      runEvaluation,
      loadSyntheticScenario,
      resetSession,
      hasActiveData,
    ]
  );

  return <AssessmentContext.Provider value={value}>{children}</AssessmentContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAssessment(): AssessmentContextValue {
  const ctx = useContext(AssessmentContext);
  if (!ctx) {
    throw new Error('useAssessment must be used within an AssessmentProvider');
  }
  return ctx;
}
