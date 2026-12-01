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
import { FOLLOW_UP_QUESTIONS, SYMPTOM_CATALOG } from '../data/symptoms';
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
  const answeredFollowUps = Object.entries(assessment.followUpAnswers).filter(
    ([, val]) => val && val !== 'skipped'
  );

  // Sends ONLY abstracted, de-identified care-level & rule labels (never custom free-text notes or PII)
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
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-4 no-print">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Report Sections
          </div>
          <nav aria-label="Report sections" className="space-y-1 text-sm border-l border-slate-200">
            {[
              { href: '#section-overview', label: 'A. Assessment Overview' },
              { href: '#section-urgency', label: 'B. Recommended Urgency' },
              { href: '#section-why', label: 'C. Why This Was Made' },
              { href: '#section-reported', label: 'D. Reported Information' },
              { href: '#section-next-steps', label: 'E. Recommended Next Steps' },
              { href: '#section-disclaimer', label: 'F. Plain Language & Disclaimer' },
            ].map((item) => (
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

        {/* Main Clinical Report Document */}
        <article className="lg:col-span-9 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {/* Document Header & Actions */}
          <header className="p-6 sm:p-8 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
                  MediSense AI Health Report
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
                Generated {new Date(evaluation.evaluatedAt).toLocaleString()} • Session-only report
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

          {/* Synthetic Demo Disclosure (when active) */}
          {isSyntheticDemoSession && (
            <div className="px-6 sm:px-8 py-3 bg-slate-900 text-slate-100 text-xs flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
              <span>
                <strong>Synthetic Demonstration Summary:</strong> Generated from fictional demo
                inputs — does not represent a real patient.
              </span>
            </div>
          )}

          {/* SECTION A: Assessment Overview */}
          <section id="section-overview" className="p-6 sm:p-8 space-y-4 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              A. Assessment Overview
            </h2>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {evaluation.skippedSafetyQuestions.length > 0
                    ? 'Completed (partial screening)'
                    : 'Completed'}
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
                  {assessment.severity || '—'} / {assessment.onset || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Region & Age</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {country.name} • {assessment.ageRange || '—'}
                </dd>
              </div>
            </dl>
            <div className="text-sm">
              <span className="text-xs text-slate-500 block">Main Reported Symptoms</span>
              <span className="font-semibold text-slate-900">
                {symptomLabels.length > 0 ? symptomLabels.join(', ') : 'Custom description only'}
              </span>
            </div>
          </section>

          {/* SECTION B: Recommended Urgency */}
          <section id="section-urgency" className="p-6 sm:p-8 space-y-4 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              B. Recommended Urgency (Prototype Category)
            </h2>

            <div className={`rounded-lg border p-5 space-y-3 ${urgencyStyle.container}`}>
              <div className="flex flex-wrap items-center gap-2.5">
                <UrgencyIcon className={`w-5 h-5 shrink-0 ${urgencyStyle.iconColor}`} aria-hidden="true" />
                <Badge variant={urgencyStyle.badgeVariant}>{urgencyStyle.label}</Badge>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {evaluation.careLevelTitle}
                </h3>
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">{evaluation.careLevelSummary}</p>
              <p className="text-xs text-slate-600">
                Prototype category based on deterministic rules — not a clinically validated
                diagnosis or triage decision. If severe symptoms arise, call{' '}
                <strong className="tabular-nums">{country.primaryEmergency.number}</strong>
                {country.code === 'IN' ? ' (ERSS) or 102 (Ambulance)' : ''}.
              </p>
            </div>

            {evaluation.skippedSafetyQuestions.length > 0 && (
              <Alert tone="caution" role="alert" title="Incomplete Safety Screening">
                You skipped {evaluation.skippedSafetyQuestions.length} safety follow-up question(s).
                Because warning signs could not be fully checked, consider consulting a clinician
                and seek immediate emergency care ({country.primaryEmergency.number}) if severe
                symptoms are present.
              </Alert>
            )}

            {evaluation.inputWarnings.length > 0 && (
              <Alert tone="neutral" role="note" title="Input Validation Notes">
                <ul className="list-disc pl-4 space-y-0.5 text-xs">
                  {evaluation.inputWarnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Alert>
            )}
          </section>

          {/* SECTION C: Why This Recommendation Was Made */}
          <section id="section-why" className="p-6 sm:p-8 space-y-4 print-break-inside-avoid">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                C. Why This Recommendation Was Made
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Exact reported inputs and deterministic rules that produced this recommendation.
                No symptoms, risk factors, or answers are invented.
              </p>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
              {evaluation.triggeredRules.map((rule) => (
                <div key={`${rule.ruleId}-${rule.matchedInput}`} className="p-4 bg-white space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{rule.matchedInput}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-500">{rule.category}</span>
                      <code className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {rule.ruleId}
                      </code>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {rule.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION D: Symptoms & Reported Information vs. Educational Context */}
          <section id="section-reported" className="p-6 sm:p-8 space-y-5 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              D. Symptoms & Reported Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* User-Provided Information */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
                  User-Reported Information
                </h3>
                <div className="text-sm space-y-2 text-slate-700">
                  <div>
                    <span className="text-xs text-slate-500 block">Selected Symptoms</span>
                    <span className="font-medium text-slate-900">
                      {symptomLabels.length > 0 ? symptomLabels.join(', ') : 'None selected'}
                    </span>
                  </div>
                  {assessment.customSymptomNotes.trim() && (
                    <div>
                      <span className="text-xs text-slate-500 block">Additional Notes</span>
                      <p className="text-slate-800">{assessment.customSymptomNotes}</p>
                    </div>
                  )}
                  {answeredFollowUps.length > 0 && (
                    <div className="pt-1">
                      <span className="text-xs text-slate-500 block mb-1">Follow-Up Answers</span>
                      <ul className="space-y-1.5 text-xs">
                        {answeredFollowUps.map(([qId, val]) => {
                          const q = FOLLOW_UP_QUESTIONS.find((item) => item.id === qId);
                          const opt = q?.options.find((o) => o.value === val);
                          return (
                            <li key={qId} className="bg-slate-50 rounded p-2 border border-slate-200">
                              <div className="text-slate-600">{q?.question ?? qId}</div>
                              <div className="font-semibold text-slate-900 mt-0.5">
                                {opt?.label ?? val}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Educational Context (Clearly Distinguished) */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-1.5">
                  General Educational Categories (Not Diagnoses)
                </h3>
                <p className="text-xs text-slate-500">
                  Broad educational categories clinicians commonly consider for these symptom types—never
                  a diagnosis or probability estimate.
                </p>
                <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                  {evaluation.educationalCauseCategories.length > 0 ? (
                    evaluation.educationalCauseCategories.map((cat) => <li key={cat}>{cat}</li>)
                  ) : (
                    <li className="text-slate-500">Discuss your reported notes with a clinician.</li>
                  )}
                </ul>
                <Link
                  to="/library"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline pt-1 no-print"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Read verified NIH MedlinePlus articles
                </Link>
              </div>
            </div>
          </section>

          {/* SECTION E: Recommended Next Steps */}
          <section id="section-next-steps" className="p-6 sm:p-8 space-y-4 print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              E. Recommended Next Steps
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900">Questions to Share with a Clinician</h3>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-5">
                  {evaluation.clinicianQuestions.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-slate-900">When to Escalate Immediately</h3>
                <p className="text-slate-700 leading-relaxed">
                  Call <strong className="tabular-nums">{country.primaryEmergency.number}</strong>
                  {country.code === 'IN' ? ' (ERSS) or 102 (Ambulance)' : ''} immediately if you
                  develop severe breathing trouble, severe or spreading chest pain, sudden facial
                  drooping, one-sided weakness, speech/vision trouble, uncontrolled bleeding,
                  airway swelling, or sudden worsening.
                </p>
                <p className="text-xs text-slate-500">
                  Do not start, stop, or adjust prescribed medications without consulting a
                  qualified healthcare professional.
                </p>
              </div>
            </div>
          </section>

          {/* SECTION F: Optional Plain-Language Explainer & Medical Disclaimer */}
          <section id="section-disclaimer" className="p-6 sm:p-8 space-y-5 bg-slate-50/70">
            <div className="space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    F. Optional Plain-Language Readability Aid
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Optional helper that rewrites the rule categories above in simpler language.
                    Sends no personal details or custom notes; never changes urgency.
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
                    Plain-Language Summary ({plainLanguageResult.mode})
                  </div>
                  <p className="leading-relaxed">{plainLanguageResult.answer}</p>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900">Medical Disclaimer — Not a Medical Diagnosis:</strong>{' '}
              MediSense AI is an informational prototype for symptom structuring and consultation
              preparation. It is not a clinically validated medical device and does not replace
              evaluation by a qualified healthcare professional.
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
