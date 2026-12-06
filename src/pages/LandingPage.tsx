import { ArrowRight, BookOpen, FileText, MapPin, PhoneCall, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAssessment } from '../context/AssessmentContext';
import { getCountryConfig } from '../data/countries';

export function LandingPage() {
  const { assessment } = useAssessment();
  const country = getCountryConfig(assessment.countryCode);

  return (
    <div className="bg-white">
      {/* Editorial Clinical Hero */}
      <section className="border-b border-slate-200 bg-[#F7F9FA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-800">
              MediSense AI • Health Information &amp; Symptom Assessment
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-[1.15]">
              Organize your symptoms, recognize warning signs, and prepare for a doctor visit.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              MediSense AI is a health-information and symptom-assessment platform that helps you
              understand reported symptoms, recognize potential emergency warning signs, prepare
              structured notes for healthcare consultations, and discover nearby healthcare
              facilities.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/questionnaire"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors"
              >
                Start Symptom Assessment
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/navigation"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 font-semibold text-sm transition-colors"
              >
                <MapPin className="w-4 h-4 text-teal-700" aria-hidden="true" />
                Find Nearby Healthcare
              </Link>
            </div>

            <p className="text-xs text-slate-500 pt-1">
              No account or personal details required. Assessment inputs remain in browser memory
              only and are cleared when you reset or close this tab. Not a medical diagnosis.
            </p>
          </div>
        </div>
      </section>

      {/* How the Platform Works */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-xl mb-10">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            How MediSense AI works
          </h2>
          <p className="text-sm text-slate-600 mt-1.5">
            Rule-based safety checks run locally in your browser without relying on AI. Every
            report shows which reported answers contributed to its guidance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 pt-8">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800">01 / Intake</span>
            <h3 className="text-base font-semibold text-slate-900">Describe symptoms clearly</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Select symptoms, duration, severity, and onset, then answer relevant, skippable
              follow-up questions.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800">02 / Safety Check</span>
            <h3 className="text-base font-semibold text-slate-900">Deterministic rule evaluation</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Predefined emergency rules immediately interrupt the assessment if warning signs are
              reported—never waiting for or deferring to AI.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800">03 / Preparation</span>
            <h3 className="text-base font-semibold text-slate-900">Transparent consultation report</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Review why a care level was suggested, print or export a clinician-ready PDF, and
              locate nearby hospitals and clinics.
            </p>
          </div>
        </div>
      </section>

      {/* Supporting Tools Strip */}
      <section className="border-t border-slate-200 bg-[#F7F9FA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/library"
            className="group bg-white border border-slate-200 hover:border-teal-600 rounded-lg p-5 transition-colors"
          >
            <BookOpen className="w-5 h-5 text-teal-700 mb-3" aria-hidden="true" />
            <h3 className="font-semibold text-slate-900 text-sm group-hover:text-teal-800">
              NIH MedlinePlus Library
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Search public health topics with official National Library of Medicine references.
            </p>
          </Link>

          <Link
            to="/consultation"
            className="group bg-white border border-slate-200 hover:border-teal-600 rounded-lg p-5 transition-colors"
          >
            <FileText className="w-5 h-5 text-teal-700 mb-3" aria-hidden="true" />
            <h3 className="font-semibold text-slate-900 text-sm group-hover:text-teal-800">
              Doctor Consultation Prep
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Add visit goals, medications, allergies, and questions to export a local PDF brief.
            </p>
          </Link>

          <Link
            to="/privacy-safety"
            className="group bg-white border border-slate-200 hover:border-teal-600 rounded-lg p-5 transition-colors"
          >
            <ShieldCheck className="w-5 h-5 text-teal-700 mb-3" aria-hidden="true" />
            <h3 className="font-semibold text-slate-900 text-sm group-hover:text-teal-800">
              Safety Rules &amp; Privacy Policy
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Inspect every deterministic emergency rule, location privacy control, and limitation.
            </p>
          </Link>
        </div>
      </section>

      {/* Emergency Notice Footer Strip */}
      <section className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <PhoneCall className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-slate-700">
              <strong className="text-slate-900">Medical emergency?</strong> Do not use this tool.
              In <strong>{country.name}</strong>, call{' '}
              <strong className="text-red-700 tabular-nums">{country.primaryEmergency.number}</strong>
              {country.code === 'IN' && (
                <>
                  {' '}
                  (ERSS) or <strong className="text-red-700 tabular-nums">102</strong> (National Ambulance Service)
                </>
              )}
              . MediSense AI cannot dispatch emergency services.
            </div>
          </div>
          <Link
            to="/navigation"
            className="text-sm font-semibold text-teal-800 hover:underline shrink-0"
          >
            Care level guide →
          </Link>
        </div>
      </section>
    </div>
  );
}
