import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  CalendarClock,
  ClipboardList,
  FileText,
  FlaskConical,
  Info,
  PhoneCall,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmergencyGuidanceScreen } from '../components/EmergencyGuidanceScreen';
import { Alert } from '../components/ui/Alert';
import { Badge, type BadgeVariant } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAssessment } from '../context/AssessmentContext';
import { getCountryConfig } from '../data/countries';
import {
  getRelevantFollowUpQuestions,
  isSafetyScreeningQuestion,
  SYMPTOM_CATALOG,
} from '../data/symptoms';
import { requestAiExplanation } from '../services/api';
import type { AiExplainerResponse, UrgencyCategory } from '../types/assessment';

const URGENCY_STYLES: Record<
  UrgencyCategory,
  {
    badgeVariant: BadgeVariant;
    label: string;
    container: string;
    Icon: typeof Info;
    iconColor: string;
  }
> = {
  emergency: {
    badgeVariant: 'emergency',
    label: 'EMERGENCY',
    container: 'bg-red-50 border-red-300',
    Icon: AlertOctagon,
    iconColor: 'text-red-700',
  },
  urgent: {
    badgeVariant: 'urgent',
    label: 'URGENT',
    container: 'bg-amber-50 border-amber-300',
    Icon: AlertTriangle,
    iconColor: 'text-amber-700',
  },
  routine: {
    badgeVariant: 'routine',
    label: 'ROUTINE',
    container: 'bg-teal-50/70 border-teal-300',
    Icon: CalendarClock,
    iconColor: 'text-teal-800',
  },
  'self-care': {
    badgeVariant: 'self-care',
    label: 'SELF-CARE INFORMATION',
    container: 'bg-slate-50 border-slate-300',
    Icon: Info,
    iconColor: 'text-slate-700',
  },
};

const REPORT_NAV = [
  { href: '#sec-1-summary', label: '1. Assessment Summary' },
  { href: '#sec-2-urgency', label: '2. Recommended Urgency' },
  { href: '#sec-3-warnings', label: '3. Warning Indicators' },
  { href: '#sec-4-symptoms', label: '4. Patient-Reported Symptoms' },
  { href: '#sec-5-followups', label: '5. Follow-Up Responses' },
  { href: '#sec-6-rules', label: '6. Triggered Safety Rules' },
  { href: '#sec-7-reasoning', label: '7. Why Each Rule Triggered' },
  { href: '#sec-8-missing', label: '8. Missing Information' },
  { href: '#sec-9-uncertainty', label: '9. Clinical Uncertainty' },
  { href: '#sec-10-next-steps', label: '10. Recommended Next Steps' },
  { href: '#sec-11-emergency', label: '11. Emergency Escalation' },
  { href: '#sec-12-limitations', label: '12. Limitations & Optional AI' },
];

export function AssessmentResultsPage() {
  const { assessment, evaluation, isSyntheticDemoSession, updateAssessment, resetSession } =
    useAssessment();
  const navigate = useNavigate();

  const [plainLanguageResult, setPlainLanguageResult] = useState<AiExplainerResponse | null>(null);
  const [plainLanguageLoading, setPlainLanguageLoading] = useState(false);
  const [plainLanguageError, setPlainLanguageError] = useState('');

  if (!evaluation) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <ClipboardList className="w-9 h-9 text-slate-400 mx-auto" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-slate-900">No Active Assessment Report</h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          MediSense AI keeps assessment data strictly in browser memory for the current session.
          Complete the questionnaire to generate a structured report.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/questionnaire"
            className="inline-flex items-center px-4 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            Start Symptom Questionnaire
          </Link>
          <Link
            to="/demo"
            className="inline-flex items-center px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
          >
            Open Synthetic Demo
          </Link>
        </div>
      </div>
    );
  }

  if (evaluation.isEmergency) {
    return (
      <EmergencyGuidanceScreen
        countryCode={assessment.countryCode}
        onChangeCountry={(code) => updateAssessment({ countryCode: code })}
        warnings={evaluation.triggeredWarnings}
        onReset={() => {
          resetSession();
          navigate('/');
        }}
      />
    );
  }

  const country = getCountryConfig(assessment.countryCode);
  const urgencyStyle = URGENCY_STYLES[evaluation.urgencyCategory];
  const UrgencyIcon = urgencyStyle.Icon;

  const symptomLabels = assessment.selectedSymptomIds.map(
    (id) => SYMPTOM_CATALOG.find((s) => s.id === id)?.label ?? id
  );
  const relevantQuestions = getRelevantFollowUpQuestions(
    assessment.selectedSymptomIds,
    assessment.ageRange
  );
  const hasIncompleteScreening =
    evaluation.unansweredSafetyQuestions.length > 0 || evaluation.skippedSafetyQuestions.length > 0;

  const handleSimplifyRules = async () => {
    setPlainLanguageLoading(true);
    setPlainLanguageError('');
    try {
      const abstractedPrompt = `Explain in plain educational language why a healthcare navigation prototype categorized a general visit as "${evaluation.careLevelTitle}" based on rules: ${evaluation.triggeredRules
        .map((r) => r.category)
        .join(', ')}.`;
      const response = await requestAiExplanation(abstractedPrompt.slice(0, 390));
      setPlainLanguageResult(response);
    } catch {
      setPlainLanguageError(
        'Optional plain-language explainer is currently unavailable. Your deterministic report above is complete without AI.'
      );
    } finally {
      setPlainLanguageLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Sticky Report Outline */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-3 no-print">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Report Sections (12)
          </div>
          <nav aria-label="Report sections" className="space-y-0.5 text-xs border-l border-slate-200">
            {REPORT_NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="block pl-3 py-1.5 text-slate-600 hover:text-slate-900 hover:border-l-2 hover:border-teal-700 -ml-px transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Main 12-Section Clinical Report Document */}
        <article className="lg:col-span-9 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {/* Document Header & Actions */}
          <header className="p-6 sm:p-8 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  MediSense AI Deterministic Health Report
                </span>
                {isSyntheticDemoSession && (
                  <Badge variant="synthetic">
                    <FlaskConical className="w-3 h-3" aria-hidden="true" />
                    Synthetic Demo Data
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Structured Care & Consultation Guidance
              </h1>
              <p className="text-xs text-slate-500 tabular-nums">
                Evaluated {new Date(evaluation.evaluatedAt).toLocaleString()} • Session-only report
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Print
              </Button>
              <Link
                to="/consultation"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                Prepare Doctor Summary & PDF
              </Link>
              <Button
                variant="subtle"
                size="sm"
                onClick={() => {
                  resetSession();
                  navigate('/');
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
          </header>

          {isSyntheticDemoSession && (
            <div className="px-6 sm:px-8 py-3 bg-slate-900 text-slate-100 text-xs flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
              <span>
                <strong>Synthetic Demonstration Summary:</strong> Generated from fictional demo
                inputs — does not represent a real patient.
              </span>
            </div>
          )}

          {/* 1. Assessment Summary */}
          <section id="sec-1-summary" className="p-6 sm:p-8 space-y-4 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Assessment Summary
            </h2>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Screening Status</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {hasIncompleteScreening ? 'Incomplete safety screening' : 'Complete screening'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Duration</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {assessment.duration || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Severity / Onset</dt>
                <dd className="font-medium text-slate-900 mt-0.5 capitalize">
                  {assessment.severity || 'Not provided'} / {assessment.onset || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Region & Age</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {country.name} • {assessment.ageRange || 'Not provided'}
                </dd>
              </div>
            </dl>
          </section>

          {/* 2. Recommended Urgency */}
          <section id="sec-2-urgency" className="p-6 sm:p-8 space-y-4 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Recommended Urgency (Prototype Category)
            </h2>
            <div className={`rounded-lg border p-5 space-y-2.5 ${urgencyStyle.container}`}>
              <div className="flex flex-wrap items-center gap-2.5">
                <UrgencyIcon
                  className={`w-5 h-5 shrink-0 ${urgencyStyle.iconColor}`}
                  aria-hidden="true"
                />
                <Badge variant={urgencyStyle.badgeVariant}>{urgencyStyle.label}</Badge>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {evaluation.careLevelTitle}
                </h3>
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{evaluation.careLevelSummary}</p>
              <p className="text-xs text-slate-600">
                Deterministic prototype category — not a clinically validated diagnosis or triage
                decision. All underlying rules are marked <strong>Pending Clinical Approval</strong>.
              </p>
            </div>
          </section>

          {/* 3. Warning Indicators */}
          <section id="sec-3-warnings" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              3. Warning Indicators
            </h2>
            <p className="text-sm text-slate-700">
              Active emergency warning rules triggered:{' '}
              <strong>{evaluation.triggeredWarnings.length}</strong>.{' '}
              {hasIncompleteScreening
                ? 'Because one or more relevant safety-critical questions were unanswered or skipped, absence of triggered emergency rules cannot be interpreted as reassuring.'
                : 'No predefined emergency rules were triggered by the answers provided; however, absence of listed signs does not guarantee safety.'}
            </p>
            {evaluation.contextualKeywordNotes.length > 0 && (
              <Alert tone="neutral" role="note" title="Supplementary Free-Text Context Notes">
                <ul className="list-disc pl-4 space-y-1 text-xs">
                  {evaluation.contextualKeywordNotes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </Alert>
            )}
          </section>

          {/* 4. Patient-Reported Symptoms */}
          <section id="sec-4-symptoms" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              4. Patient-Reported Symptoms
            </h2>
            <p className="text-sm font-semibold text-slate-900">
              {symptomLabels.length > 0 ? symptomLabels.join(', ') : 'Custom description only'}
            </p>
            {assessment.customSymptomNotes.trim() && (
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 text-sm text-slate-800">
                <span className="text-xs font-semibold text-slate-500 block mb-1">
                  Additional Notes Provided
                </span>
                {assessment.customSymptomNotes}
              </div>
            )}
          </section>

          {/* 5. Relevant Follow-Up Responses */}
          <section id="sec-5-followups" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              5. Relevant Follow-Up Responses
            </h2>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
              {relevantQuestions.map((q) => {
                const state = evaluation.followUpAnswerStates[q.id] ?? 'unanswered';
                const rawVal = assessment.followUpAnswers[q.id];
                const optionLabel = q.options.find((o) => o.value === rawVal)?.label;
                const safetyCritical = isSafetyScreeningQuestion(q);

                return (
                  <div key={q.id} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs sm:text-sm">
                    <div className="space-y-0.5">
                      <div className="text-slate-700 font-medium">{q.question}</div>
                      <div className="text-slate-900 font-semibold">
                        {state === 'answered' && (optionLabel ?? rawVal)}
                        {state === 'skipped' && (
                          <span className="text-amber-800">Explicitly skipped by user</span>
                        )}
                        {state === 'unanswered' && (
                          <span className="text-amber-800">Not answered</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {safetyCritical && <Badge variant="neutral">Safety Check</Badge>}
                      <Badge
                        variant={
                          state === 'answered' ? 'routine' : safetyCritical ? 'urgent' : 'neutral'
                        }
                      >
                        {state === 'answered'
                          ? 'Answered'
                          : state === 'skipped'
                            ? 'Skipped'
                            : 'Unanswered'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 6. Triggered Safety Rules */}
          <section id="sec-6-rules" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                6. Triggered Safety Rules
              </h2>
              <Badge variant="urgent">All Rules: Pending Clinical Approval</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {evaluation.triggeredRules.map((rule) => (
                <div
                  key={`${rule.ruleId}-chip`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-xs"
                >
                  <code className="font-semibold text-slate-900">{rule.ruleId}</code>
                  <span className="text-slate-500">v{rule.version}</span>
                  <span className="text-slate-600">({rule.category})</span>
                </div>
              ))}
            </div>
          </section>

          {/* 7. Why Each Rule Was Triggered */}
          <section id="sec-7-reasoning" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              7. Why Each Rule Was Triggered
            </h2>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
              {evaluation.triggeredRules.map((rule) => (
                <div key={`${rule.ruleId}-${rule.matchedInput}`} className="p-4 bg-white space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{rule.matchedInput}</span>
                    <code className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      {rule.ruleId} • {rule.reviewerStatus.replace(/_/g, ' ')}
                    </code>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {rule.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 8. Missing Information */}
          <section id="sec-8-missing" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              8. Missing Information & Incomplete Screening
            </h2>
            {evaluation.unansweredSafetyQuestions.length === 0 &&
            evaluation.skippedSafetyQuestions.length === 0 &&
            evaluation.inputWarnings.length === 0 ? (
              <p className="text-sm text-slate-700">
                All relevant safety-critical screening questions were answered and no invalid inputs
                were detected.
              </p>
            ) : (
              <div className="space-y-3">
                {evaluation.unansweredSafetyQuestions.length > 0 && (
                  <Alert
                    tone="caution"
                    role="alert"
                    title={`Unanswered Safety-Critical Questions (${evaluation.unansweredSafetyQuestions.length})`}
                  >
                    <p className="text-xs mb-1.5">
                      These questions were left unanswered and are never treated as &ldquo;No&rdquo;:
                    </p>
                    <ul className="list-disc pl-4 space-y-0.5 text-xs">
                      {evaluation.unansweredSafetyQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </Alert>
                )}

                {evaluation.skippedSafetyQuestions.length > 0 && (
                  <Alert
                    tone="caution"
                    role="alert"
                    title={`Explicitly Skipped Safety-Critical Questions (${evaluation.skippedSafetyQuestions.length})`}
                  >
                    <ul className="list-disc pl-4 space-y-0.5 text-xs">
                      {evaluation.skippedSafetyQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </Alert>
                )}

                {evaluation.inputWarnings.length > 0 && (
                  <Alert tone="neutral" role="note" title="Input Validation Notices">
                    <ul className="list-disc pl-4 space-y-0.5 text-xs">
                      {evaluation.inputWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
              </div>
            )}
          </section>

          {/* 9. Clinical Uncertainty */}
          <section id="sec-9-uncertainty" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              9. Clinical Uncertainty & Educational Context (Non-Diagnostic)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Many overlapping health conditions can present with similar symptoms. MediSense AI
              does not assign disease probabilities or rule out serious conditions. Broad
              educational categories often reviewed by clinicians for these symptom types include:
            </p>
            <ul className="space-y-1 text-sm text-slate-700 list-disc pl-5">
              {evaluation.educationalCauseCategories.length > 0 ? (
                evaluation.educationalCauseCategories.map((cat) => <li key={cat}>{cat}</li>)
              ) : (
                <li className="text-slate-500">Discuss your reported notes directly with a clinician.</li>
              )}
            </ul>
            <Link
              to="/library"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline pt-1 no-print"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Read verified NIH MedlinePlus articles
            </Link>
          </section>

          {/* 10. Recommended Next Steps */}
          <section id="sec-10-next-steps" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              10. Recommended Next Steps
            </h2>
            <p className="text-sm text-slate-700">
              Share this structured summary with a licensed clinician. Suggested questions to bring
              to your appointment:
            </p>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
              {evaluation.clinicianQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap gap-3 no-print">
              <Link
                to="/navigation"
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                Find nearby verified hospitals →
              </Link>
              <Link
                to="/consultation"
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                Customize & export PDF report →
              </Link>
            </div>
          </section>

          {/* 11. Emergency Escalation Instructions */}
          <section id="sec-11-emergency" className="p-6 sm:p-8 space-y-3 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              11. Emergency Escalation Instructions
            </h2>
            <div className="bg-red-50/70 border border-red-200 rounded-md p-4 flex items-start gap-3 text-sm text-slate-800">
              <PhoneCall className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p>
                  Seek immediate emergency care in <strong>{country.name}</strong> by dialing{' '}
                  <strong className="text-red-800 tabular-nums">
                    {country.primaryEmergency.number}
                  </strong>
                  {country.code === 'IN' && (
                    <>
                      {' '}
                      (ERSS) or <strong className="text-red-800 tabular-nums">102</strong> (National
                      Ambulance Service)
                    </>
                  )}{' '}
                  if you develop severe breathing trouble, crushing/spreading chest pain, sudden
                  facial drooping, one-sided weakness, speech/vision trouble, seizure, stiff neck
                  with fever, uncontrolled bleeding, airway swelling, or sudden worsening.
                </p>
                <p className="text-xs text-slate-600">
                  MediSense AI cannot dispatch an ambulance or contact emergency services on your
                  behalf.
                </p>
              </div>
            </div>
          </section>

          {/* 12. Medical Limitations & Optional AI Readability Aid (Clearly Separated) */}
          <section id="sec-12-limitations" className="p-6 sm:p-8 space-y-5 bg-slate-50/70">
            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                12. Medical Limitations & Disclaimer
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">Not a Medical Diagnosis:</strong> MediSense AI
                is an informational prototype for symptom structuring and consultation preparation.
                It is not clinically validated, is not a certified medical device, does not prescribe
                medications, and does not replace evaluation by a licensed healthcare professional.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Optional Plain-Language AI Readability Aid (Separate from Deterministic Engine)
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Sends only abstracted care-level and rule category names — never personal
                    details or custom notes. Never alters urgency or rules.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={plainLanguageLoading}
                  onClick={() => void handleSimplifyRules()}
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                  {plainLanguageLoading ? 'Simplifying...' : 'Explain in Simpler Language'}
                </Button>
              </div>

              {plainLanguageError && (
                <Alert tone="neutral" role="status">
                  {plainLanguageError}
                </Alert>
              )}

              {plainLanguageResult && (
                <div className="bg-white border border-slate-200 rounded-md p-4 space-y-2 text-sm text-slate-700">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {plainLanguageResult.mode === 'gemini'
                      ? 'Live AI Readability Explanation (Gemini)'
                      : 'Offline Educational Fallback (Not Live AI)'}
                  </div>
                  <p className="leading-relaxed">{plainLanguageResult.answer}</p>
                </div>
              )}
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
