import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FlaskConical,
  Search,
  SkipForward,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { EmergencyGuidanceScreen } from '../components/EmergencyGuidanceScreen';
import { Badge } from '../components/ui/Badge';
import { useAssessment } from '../context/AssessmentContext';
import { COUNTRIES } from '../data/countries';
import {
  getRelevantFollowUpQuestions,
  isSafetyScreeningQuestion,
  SYMPTOM_CATALOG,
} from '../data/symptoms';
import { evaluateAssessment } from '../engine/safetyEngine';
import type {
  AgeRange,
  SymptomDuration,
  SymptomOnset,
  SymptomSeverity,
} from '../types/assessment';

const AGE_OPTIONS: Array<{ value: AgeRange; label: string }> = [
  { value: 'under-18', label: 'Under 18' },
  { value: '18-29', label: '18 – 29' },
  { value: '30-44', label: '30 – 44' },
  { value: '45-64', label: '45 – 64' },
  { value: '65-plus', label: '65+' },
];

const DURATION_OPTIONS: Array<{ value: SymptomDuration; label: string }> = [
  { value: 'less-than-24h', label: 'Less than 24 hours' },
  { value: '1-3-days', label: '1 – 3 days' },
  { value: '4-7-days', label: '4 – 7 days' },
  { value: '1-4-weeks', label: '1 – 4 weeks' },
  { value: 'more-than-1-month', label: 'More than 1 month' },
];

const SEVERITY_OPTIONS: Array<{ value: SymptomSeverity; label: string; desc: string }> = [
  { value: 'mild', label: 'Mild', desc: 'Noticeable, but able to continue usual activities' },
  { value: 'moderate', label: 'Moderate', desc: 'Uncomfortable and limiting normal activities' },
  { value: 'severe', label: 'Severe', desc: 'Intense, distressing, or interfering with rest' },
];

const ONSET_OPTIONS: Array<{ value: SymptomOnset; label: string }> = [
  { value: 'sudden', label: 'Sudden (minutes to hours)' },
  { value: 'gradual', label: 'Gradual (over days)' },
  { value: 'recurring', label: 'Recurring / comes and goes' },
  { value: 'unsure', label: 'Not sure' },
];

export function SymptomQuestionnairePage() {
  const {
    assessment,
    isSyntheticDemoSession,
    updateAssessment,
    toggleSymptom,
    setFollowUpAnswer,
    runEvaluation,
    resetSession,
  } = useAssessment();
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as { initialStep?: 1 | 2 | 3 } | null;

  const [step, setStep] = useState<1 | 2 | 3>(routeState?.initialStep ?? 1);
  const [searchTerm, setSearchTerm] = useState('');
  const [validationError, setValidationError] = useState('');

  // Synchronize step whenever GuidedDemoPage or another route navigates here with initialStep
  useEffect(() => {
    if (routeState?.initialStep) {
      setStep(routeState.initialStep);
      setValidationError('');
    }
  }, [location.key, routeState?.initialStep]);

  // Run deterministic safety check synchronously on every render so emergency warnings
  // interrupt immediately without waiting for any network or AI call.
  const liveSafetyCheck = useMemo(() => evaluateAssessment(assessment), [assessment]);

  const filteredSymptoms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return SYMPTOM_CATALOG;
    return SYMPTOM_CATALOG.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  const followUpQuestions = useMemo(
    () => getRelevantFollowUpQuestions(assessment.selectedSymptomIds, assessment.ageRange),
    [assessment.selectedSymptomIds, assessment.ageRange]
  );

  // Immediate emergency stop if any warning sign is detected
  if (liveSafetyCheck.isEmergency) {
    return (
      <EmergencyGuidanceScreen
        countryCode={assessment.countryCode}
        onChangeCountry={(code) => updateAssessment({ countryCode: code })}
        warnings={liveSafetyCheck.triggeredWarnings}
        onReset={() => {
          resetSession();
          setStep(1);
        }}
      />
    );
  }

  const handleNextFromStep1 = () => {
    if (!assessment.ageRange) {
      setValidationError('Please select an age range to continue.');
      return;
    }
    if (!assessment.duration || !assessment.severity) {
      setValidationError('Please select symptom duration and severity.');
      return;
    }
    setValidationError('');
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (assessment.selectedSymptomIds.length === 0 && !assessment.customSymptomNotes.trim()) {
      setValidationError('Please select at least one symptom or enter a brief symptom description.');
      return;
    }
    setValidationError('');
    setStep(3);
  };

  const handleCompleteAssessment = () => {
    const result = runEvaluation(assessment);
    if (!result.isEmergency) {
      navigate('/results');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Header & Numbered Clinical Stepper */}
      <div className="space-y-4">
        {isSyntheticDemoSession && (
          <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-2.5 text-xs text-teal-900 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            <span>
              <strong>Synthetic Demo Data Active:</strong> Fictional demonstration values loaded —
              not a real patient record.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Symptom Questionnaire — Step {step} of 3
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-1">
              {step === 1 && 'Basic Context & Symptom Intensity'}
              {step === 2 && 'Select Symptoms & Details'}
              {step === 3 && 'Structured Follow-Up Questions'}
            </h1>
          </div>
        </div>

        <nav aria-label="Assessment progress" className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { id: 1 as const, label: 'Context & Severity' },
            { id: 2 as const, label: 'Symptom Selection' },
            { id: 3 as const, label: 'Safety Follow-Ups' },
          ].map((item) => {
            const isActive = step === item.id;
            const isComplete = step > item.id;
            return (
              <div
                key={item.id}
                aria-current={isActive ? 'step' : undefined}
                className={`rounded-lg border px-3 py-2.5 flex items-center gap-2.5 transition-colors ${
                  isActive
                    ? 'border-teal-600 bg-teal-50/70 text-[#0B1F3A]'
                    : isComplete
                      ? 'border-teal-200 bg-white text-teal-800'
                      : 'border-slate-200 bg-white text-slate-500'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                    isComplete
                      ? 'bg-teal-600 text-white'
                      : isActive
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isComplete ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : item.id}
                </span>
                <span className="text-xs sm:text-sm font-semibold truncate">{item.label}</span>
              </div>
            );
          })}
        </nav>
      </div>

      {validationError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {validationError}
        </div>
      )}

      {/* STEP 1: Basic Info */}
      {step === 1 && (
        <motion.div
          key="step-1"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="clinical-card p-6 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="q-country" className="block text-sm font-medium text-slate-700 mb-1.5">
                Country (for local emergency contacts)
              </label>
              <select
                id="q-country"
                value={assessment.countryCode}
                onChange={(e) => updateAssessment({ countryCode: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.primaryEmergency.number})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="q-age" className="block text-sm font-medium text-slate-700 mb-1.5">
                Age Range *
              </label>
              <select
                id="q-age"
                value={assessment.ageRange}
                onChange={(e) => updateAssessment({ ageRange: e.target.value as AgeRange | '' })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="">Select age range...</option>
                {AGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="q-duration" className="block text-sm font-medium text-slate-700 mb-1.5">
                How long have symptoms been present? *
              </label>
              <select
                id="q-duration"
                value={assessment.duration}
                onChange={(e) =>
                  updateAssessment({ duration: e.target.value as SymptomDuration | '' })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="">Select duration...</option>
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="q-onset" className="block text-sm font-medium text-slate-700 mb-1.5">
                How did the symptoms begin?
              </label>
              <select
                id="q-onset"
                value={assessment.onset}
                onChange={(e) => updateAssessment({ onset: e.target.value as SymptomOnset | '' })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="">Select onset...</option>
                {ONSET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">
              Overall Symptom Severity *
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SEVERITY_OPTIONS.map((opt) => {
                const selected = assessment.severity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => updateAssessment({ severity: opt.value })}
                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-sm text-[#0B1F3A]">{opt.label}</div>
                    <div className="text-xs text-slate-600 mt-1">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleNextFromStep1}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132D52] text-white text-sm font-semibold cursor-pointer"
            >
              Next: Select Symptoms
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}

      {/* STEP 2: Searchable Symptom Selection */}
      {step === 2 && (
        <div className="clinical-card p-6 space-y-6">
          <div>
            <label htmlFor="symptom-search" className="block text-sm font-medium text-slate-700 mb-1.5">
              Search symptoms (select one or more)
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="symptom-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search e.g. headache, fever, cough, dizziness, chest pain..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Selected chips */}
          {assessment.selectedSymptomIds.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
              <div className="text-xs font-semibold text-slate-600 mb-2">
                Selected Symptoms ({assessment.selectedSymptomIds.length}):
              </div>
              <div className="flex flex-wrap gap-2">
                {assessment.selectedSymptomIds.map((id) => {
                  const sym = SYMPTOM_CATALOG.find((s) => s.id === id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleSymptom(id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B1F3A] text-white text-xs font-medium cursor-pointer hover:bg-[#132D52]"
                    >
                      {sym?.label ?? id}
                      <span aria-hidden="true">×</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Symptom Catalog List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-96 overflow-y-auto pr-1">
            {filteredSymptoms.map((symptom) => {
              const isSelected = assessment.selectedSymptomIds.includes(symptom.id);
              return (
                <button
                  key={symptom.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleSymptom(symptom.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                    symptom.isRedFlag
                      ? 'border-red-200 bg-red-50/50 hover:border-red-400'
                      : isSelected
                        ? 'border-teal-600 bg-teal-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-900">{symptom.label}</span>
                      {symptom.isRedFlag && (
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-red-100 text-red-800">
                          Urgent Sign
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{symptom.description}</p>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />}
                </button>
              );
            })}
          </div>

          {/* Custom Symptom Notes */}
          <div>
            <label htmlFor="custom-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
              Additional symptom description (optional, session-only — do not include your name)
            </label>
            <textarea
              id="custom-notes"
              rows={3}
              maxLength={400}
              value={assessment.customSymptomNotes}
              onChange={(e) => updateAssessment({ customSymptomNotes: e.target.value })}
              placeholder="Briefly describe anything else you want to remember for your doctor..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={handleNextFromStep2}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132D52] text-white text-sm font-semibold cursor-pointer"
            >
              Next: Follow-Up Questions
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Follow-Up Questions */}
      {step === 3 && (
        <div className="space-y-4">
          {followUpQuestions.map((q) => {
            const currentVal = assessment.followUpAnswers[q.id] ?? '';
            const safetyCritical = isSafetyScreeningQuestion(q);
            const statusLabel =
              currentVal === 'skipped'
                ? 'Skipped'
                : currentVal
                  ? 'Answered'
                  : 'Unanswered';
            return (
              <div key={q.id} className="clinical-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {safetyCritical && <Badge variant="urgent">Safety Check</Badge>}
                      <Badge variant={currentVal && currentVal !== 'skipped' ? 'routine' : 'neutral'}>
                        {statusLabel}
                      </Badge>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900">{q.question}</h2>
                    {q.helperText && <p className="text-xs text-slate-500 mt-1">{q.helperText}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => setFollowUpAnswer(q.id, 'skipped')}
                    className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border shrink-0 cursor-pointer ${
                      currentVal === 'skipped'
                        ? 'bg-slate-200 border-slate-300 text-slate-800'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                    Skip
                  </button>
                </div>

                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const checked = currentVal === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt.value}
                          checked={checked}
                          onChange={() => setFollowUpAnswer(q.id, opt.value)}
                          className="accent-teal-600"
                        />
                        <span className="text-sm text-slate-800">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between pt-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={handleCompleteAssessment}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              Generate Assessment Summary
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
