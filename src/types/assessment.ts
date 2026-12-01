export type AgeRange =
  | 'under-18'
  | '18-29'
  | '30-44'
  | '45-64'
  | '65-plus';

export type SymptomDuration =
  | 'less-than-24h'
  | '1-3-days'
  | '4-7-days'
  | '1-4-weeks'
  | 'more-than-1-month';

export type SymptomSeverity = 'mild' | 'moderate' | 'severe';

export type SymptomOnset = 'sudden' | 'gradual' | 'recurring' | 'unsure';

export type CareLevel =
  | 'emergency'
  | 'urgent_care'
  | 'prompt_medical_evaluation'
  | 'routine_primary_care'
  | 'self_care_monitoring';

export type UrgencyCategory = 'emergency' | 'urgent' | 'routine' | 'self-care';

export interface RuleTrigger {
  ruleId: string;
  category: string;
  matchedInput: string;
  explanation: string;
  careLevelImpact: CareLevel;
}

export interface EmergencyContact {
  number: string;
  label: string;
  description: string;
}

export interface CountryConfig {
  code: string;
  name: string;
  primaryEmergency: EmergencyContact;
  secondaryContacts: EmergencyContact[];
}

export interface SymptomItem {
  id: string;
  label: string;
  category:
    | 'Respiratory'
    | 'Cardiovascular'
    | 'Neurological'
    | 'Digestive'
    | 'General'
    | 'Musculoskeletal'
    | 'Skin & Allergic'
    | 'Emergency Warning';
  description: string;
  isRedFlag?: boolean;
  educationalCategories: string[];
}

export interface FollowUpOption {
  value: string;
  label: string;
  triggersEmergencyRuleId?: string;
  elevatesCareLevel?: Exclude<CareLevel, 'emergency'>;
}

export interface FollowUpQuestion {
  id: string;
  symptomIds: string[]; // 'all' or specific symptom IDs
  question: string;
  helperText?: string;
  options: FollowUpOption[];
}

export interface EmergencyRule {
  id: string;
  title: string;
  category: string;
  reason: string;
  immediateAction: string;
  triggerSymptomIds: string[];
  triggerSevereSymptomIds?: string[];
  triggerKeywords: string[];
}

export interface TriggeredWarningSign {
  ruleId: string;
  title: string;
  reason: string;
  immediateAction: string;
  matchedInput: string;
}

export interface AssessmentInput {
  countryCode: string;
  ageRange: AgeRange | '';
  mainSymptomId: string;
  selectedSymptomIds: string[];
  customSymptomNotes: string;
  duration: SymptomDuration | '';
  severity: SymptomSeverity | '';
  onset: SymptomOnset | '';
  followUpAnswers: Record<string, string>; // questionId -> optionValue or 'skipped'
}

export interface SafetyEvaluationResult {
  isEmergency: boolean;
  urgencyCategory: UrgencyCategory;
  triggeredWarnings: TriggeredWarningSign[];
  triggeredRules: RuleTrigger[];
  inputWarnings: string[];
  careLevel: CareLevel;
  careLevelTitle: string;
  careLevelSummary: string;
  educationalCauseCategories: string[];
  clinicianQuestions: string[];
  safetyReminders: string[];
  skippedSafetyQuestions: string[];
  evaluatedAt: string;
}

export interface MedlinePlusItem {
  title: string;
  url: string;
  snippet: string;
  organization: string;
}

export interface MedlinePlusResponse {
  query: string;
  total: number;
  source: string;
  attribution: string;
  results: MedlinePlusItem[];
  fallback?: boolean;
  message?: string;
}

export interface AiExplainerResponse {
  answer: string;
  aiConfigured: boolean;
  mode: 'gemini' | 'fallback' | 'emergency_redirect';
  disclaimer: string;
  suggestedFollowUps: string[];
  emergencyDetected?: boolean;
}
