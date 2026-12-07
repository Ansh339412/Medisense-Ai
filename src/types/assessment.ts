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

export type FollowUpAnswerState = 'answered' | 'skipped' | 'unanswered';

export type ReviewerStatus = 'pending_clinical_approval' | 'clinically_reviewed';

export interface RuleTrigger {
  ruleId: string;
  category: string;
  matchedInput: string;
  explanation: string;
  careLevelImpact: CareLevel;
  reviewerStatus: ReviewerStatus;
  version: string;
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
  ageRanges?: AgeRange[]; // optional age-appropriate clinical pathway restriction
  domain:
    | 'safety_screening'
    | 'progression'
    | 'body_region'
    | 'frequency_episodes'
    | 'medical_history'
    | 'medications_allergies'
    | 'family_history'
    | 'pregnancy_screening';
  question: string;
  helperText?: string;
  options: FollowUpOption[];
}

export interface EmergencyRule {
  id: string;
  title: string;
  category: string;
  clinicalCategory:
    | 'Respiratory'
    | 'Cardiovascular'
    | 'Neurological'
    | 'Infectious'
    | 'Toxicological'
    | 'Trauma & Hemorrhage'
    | 'Immunological'
    | 'Mental Health';
  reason: string;
  immediateAction: string;
  triggerSymptomIds: string[];
  triggerSevereSymptomIds?: string[];
  triggerKeywords: string[];
  exclusionConditions: string[];
  clinicalReference: string;
  reviewerStatus: ReviewerStatus;
  version: string;
}

export interface TriggeredWarningSign {
  ruleId: string;
  title: string;
  clinicalCategory: EmergencyRule['clinicalCategory'];
  reason: string;
  immediateAction: string;
  matchedInput: string;
  reviewerStatus: ReviewerStatus;
  version: string;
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
  contextualKeywordNotes: string[];
  careLevel: CareLevel;
  careLevelTitle: string;
  careLevelSummary: string;
  educationalCauseCategories: string[];
  clinicianQuestions: string[];
  safetyReminders: string[];
  skippedSafetyQuestions: string[];
  unansweredSafetyQuestions: string[];
  followUpAnswerStates: Record<string, FollowUpAnswerState>;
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

export interface EducationalSourceLink {
  title: string;
  url: string;
  publisher: string;
}

export interface AiExplainerResponse {
  answer: string;
  aiConfigured: boolean;
  mode: 'gemini' | 'fallback' | 'emergency_redirect';
  providerStatus?: 'live_gemini' | 'curated_fallback' | 'provider_unavailable_fallback' | 'emergency_override';
  disclaimer: string;
  suggestedFollowUps: string[];
  sources?: EducationalSourceLink[];
  emergencyDetected?: boolean;
}

export type FacilityCategory =
  | 'emergency_department'
  | 'government_hospital'
  | 'multispeciality_hospital'
  | 'general_hospital'
  | 'hospital'
  | 'community_health_centre'
  | 'primary_health_centre'
  | 'clinic'
  | 'other_healthcare';

export interface ResolvedLocationInfo {
  displayLabel: string;
  locality?: string;
  city?: string;
  district?: string;
  state?: string;
  country?: string;
  approximate?: boolean;
}

export interface HospitalRecord {
  id: string;
  name: string;
  facilityCategory: FacilityCategory;
  facilityGroup: 'hospital' | 'clinic_or_other';
  categoryLabel: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  distanceKm: number;
  directionsUrl: string;
  contactPhone: string | null;
  website: string | null;
  specialties: string[];
  emergencyServiceStatus: 'reported_yes' | 'reported_no' | 'unverified';
  listingSource: 'openstreetmap' | 'google_places';
  sourceAttribution: string;
  lastUpdated: string | null;
}

export interface LocationCandidate {
  displayLabel: string;
  lat: number;
  lng: number;
  country?: string;
}

export interface HospitalSearchResponse {
  locationLabel: string;
  resolvedLocation: ResolvedLocationInfo;
  center: {
    lat: number;
    lng: number;
  } | null;
  radiusKm: number;
  provider: 'openstreetmap' | 'google_places';
  sourceAttribution: string;
  retrievedAt: string;
  hospitals: HospitalRecord[];
  ambiguousLocations?: LocationCandidate[];
  fallback?: boolean;
  invalidLocation?: boolean;
  message?: string;
}
