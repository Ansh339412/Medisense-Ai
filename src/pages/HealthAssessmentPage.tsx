import { ArrowRight, CheckCircle2, Lock, ShieldAlert, Stethoscope } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAssessment } from '../context/AssessmentContext';
import { COUNTRIES, getCountryConfig } from '../data/countries';
import type { AgeRange } from '../types/assessment';

const AGE_RANGES: Array<{ value: AgeRange; label: string }> = [
  { value: 'under-18', label: 'Under 18' },
  { value: '18-29', label: '18 – 29' },
  { value: '30-44', label: '30 – 44' },
  { value: '45-64', label: '45 – 64' },
  { value: '65-plus', label: '65 and older' },
];

export function HealthAssessmentPage() {
  const { assessment, updateAssessment } = useAssessment();
  const navigate = useNavigate();
  const country = getCountryConfig(assessment.countryCode);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Health Assessment Overview
        </p>
        <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">
          Structured Symptom & Safety Check
        </h1>
        <p className="text-slate-600 mt-2 text-base leading-relaxed">
          Answer a few brief, structured questions to screen for predefined emergency warning signs,
          identify an appropriate care level, and build a consultation summary for your doctor.
        </p>
      </div>

      {/* Non-diagnostic notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3.5">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm text-amber-950 space-y-1">
          <p className="font-semibold">Important Safety Information</p>
          <p className="text-amber-900">
            This assessment is <strong>not a medical diagnosis</strong>. If you are experiencing
            severe chest pain, severe trouble breathing, sudden facial drooping, weakness on one
            side, heavy bleeding, or unconsciousness, stop now and call{' '}
            <strong>{country.primaryEmergency.number}</strong>
            {country.code === 'IN' ? ' or 102' : ''} immediately.
          </p>
        </div>
      </div>

      {/* How it works */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            step: '1. Select Context & Symptoms',
            desc: 'Choose your age range, country, primary symptom, duration, severity, and associated symptoms.',
          },
          {
            step: '2. Follow-Up Safety Check',
            desc: 'Answer targeted, skippable follow-up questions checked by our deterministic emergency rule engine.',
          },
          {
            step: '3. Consultation Summary',
            desc: 'Review care-level guidance, educational cause categories, clinician questions, and export a PDF.',
          },
        ].map((item) => (
          <div key={item.step} className="clinical-card p-5">
            <div className="flex items-center gap-2 text-teal-700 font-semibold text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              {item.step}
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Quick Start Card */}
      <div className="clinical-card p-6 space-y-6">
        <div className="flex items-center gap-2 text-[#0B1F3A] font-semibold">
          <Stethoscope className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Quick Setup (No Name, Email, or Phone Required)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="overview-country" className="block text-sm font-medium text-slate-700 mb-1.5">
              Country / Emergency Region
            </label>
            <select
              id="overview-country"
              value={assessment.countryCode}
              onChange={(e) => updateAssessment({ countryCode: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} — Emergency: {c.primaryEmergency.number}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="overview-age" className="block text-sm font-medium text-slate-700 mb-1.5">
              Age Range
            </label>
            <select
              id="overview-age"
              value={assessment.ageRange}
              onChange={(e) => updateAssessment({ ageRange: e.target.value as AgeRange | '' })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
            >
              <option value="">Select age range...</option>
              {AGE_RANGES.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Lock className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            Stored in temporary browser memory only — cleared when you reset or close this tab.
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/privacy-safety"
              className="text-sm font-medium text-slate-600 hover:text-[#0B1F3A]"
            >
              Privacy details
            </Link>
            <button
              type="button"
              onClick={() => navigate('/questionnaire')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132D52] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Continue to Questionnaire
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
