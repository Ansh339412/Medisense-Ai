import { Database, Lock, Server, ShieldAlert, ShieldCheck } from 'lucide-react';
import { EMERGENCY_RULE_REGISTRY } from '../engine/safetyEngine';

export function PrivacySafetyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Governance & Transparency
        </p>
        <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">
          Privacy, Security & Clinical Safety
        </h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
          MediSense AI is engineered around data minimization, deterministic emergency escalation,
          and clear non-diagnostic boundaries.
        </p>
      </div>

      {/* Healthcare Safety Boundaries */}
      <section className="clinical-card p-6 space-y-3">
        <h2 className="text-lg font-semibold text-[#0B1F3A] flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Non-Negotiable Healthcare Safety Boundaries
        </h2>
        <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
          <li>MediSense AI is an educational and healthcare navigation tool — <strong>NOT a medical diagnostic device</strong>.</li>
          <li>It never diagnoses diseases, claims medical certainty, prescribes medications, recommends dosages, or advises stopping prescribed treatment.</li>
          <li>It never generates fabricated medical references or unvalidated clinical probabilities.</li>
          <li>Absence of listed emergency warning signs never guarantees that a user is safe.</li>
          <li>MediSense AI does not claim HIPAA compliance or medical device regulatory certification.</li>
        </ul>
      </section>

      {/* Privacy & Data Handling */}
      <section className="clinical-card p-6 space-y-3">
        <h2 className="text-lg font-semibold text-[#0B1F3A] flex items-center gap-2">
          <Lock className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Privacy & Data Minimization
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-700">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="font-semibold text-[#0B1F3A] flex items-center gap-1.5">
              <Database className="w-4 h-4 text-teal-700" aria-hidden="true" />
              Zero Default Persistence
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Symptom inputs stay strictly in temporary browser memory. Nothing is written to
              localStorage, sessionStorage, cookies, URL parameters, or console logs.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="font-semibold text-[#0B1F3A] flex items-center gap-1.5">
              <Server className="w-4 h-4 text-teal-700" aria-hidden="true" />
              External API Isolation
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              MedlinePlus receives only public health topic search keywords. The optional Gemini AI
              Explainer is isolated from symptom assessments and blocks personal identifiers.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 sm:col-span-2">
            <div className="font-semibold text-[#0B1F3A] flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-teal-700" aria-hidden="true" />
              Location Data &amp; Nearby Healthcare Discovery
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Browser location permission is requested only when you visit the Healthcare Navigation
              page—never on the landing page or during symptom assessment. When granted, coordinates
              are rounded to 3 decimal places (~110 m precision) before querying the server to
              resolve a readable locality (via OpenStreetMap Nominatim) and find nearby hospitals
              and clinics. Coordinates are never saved in localStorage, sessionStorage, cookies, or
              user profiles, and can be cleared at any time with one click.
            </p>
          </div>
        </div>
      </section>

      {/* Deterministic Emergency Rule Registry */}
      <section className="clinical-card p-6 space-y-3">
        <h2 className="text-lg font-semibold text-[#0B1F3A] flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Deterministic Emergency Rule Registry ({EMERGENCY_RULE_REGISTRY.length} Active Rules)
        </h2>
        <p className="text-xs text-slate-600">
          These rules run locally and synchronously with zero dependency on external AI services:
        </p>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {EMERGENCY_RULE_REGISTRY.map((rule) => (
            <div key={rule.id} className="p-3.5 bg-white space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-sm text-slate-900">
                  {rule.title}{' '}
                  <code className="text-[11px] font-normal text-slate-500">
                    ({rule.id} v{rule.version})
                  </code>
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {rule.clinicalCategory}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                    Pending Clinical Approval
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600">{rule.reason}</p>
              <p className="text-[11px] text-slate-500">Reference: {rule.clinicalReference}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
