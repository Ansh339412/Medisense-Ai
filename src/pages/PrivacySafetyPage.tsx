import { Database, ExternalLink, FileText, Lock, Server, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { EMERGENCY_RULE_REGISTRY } from '../engine/safetyEngine';

export function PrivacySafetyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
          Governance, Privacy &amp; Terms
        </p>
        <h1 className="text-3xl font-bold text-slate-900 mt-1">
          Privacy Policy, Terms of Use &amp; Clinical Safety
        </h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
          MediSense AI is a health-information and symptom-assessment platform built around data
          minimization, deterministic emergency screening, and transparent limitations.
        </p>
      </div>

      {/* Technical vs Clinical Readiness */}
      <section className="clinical-card p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Medical Limitations &amp; Clinical Approval Boundary
        </h2>
        <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
          <li>
            MediSense AI is a health-information and consultation-preparation platform —{' '}
            <strong>NOT a medical diagnostic device</strong> or an approved clinical triage service.
          </li>
          <li>
            It never diagnoses diseases, prescribes medication, recommends dosages, or advises
            stopping prescribed treatment.
          </li>
          <li>
            <strong>Technical readiness is not clinical validation:</strong> All safety and urgency
            rules below are currently marked <strong>Pending Clinical Approval</strong> and require
            formal review by licensed healthcare professionals before clinical use.
          </li>
          <li>
            Absence of listed warning signs never guarantees safety. For emergencies, contact your
            local emergency services directly (e.g., 112 / 102 in India).
          </li>
        </ul>
      </section>

      {/* Privacy Policy */}
      <section className="clinical-card p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Lock className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Privacy Policy &amp; Data Flow
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-slate-700">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-teal-700" aria-hidden="true" />
              What Stays in Browser Memory
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              No account, name, email, or phone number is collected. Symptom selections, follow-up
              answers, notes, and consultation PDF drafts stay strictly in temporary browser memory
              and are never written to localStorage, sessionStorage, cookies, or URLs. Click{' '}
              <strong>Reset</strong> or close the tab to clear immediately.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Server className="w-4 h-4 text-teal-700" aria-hidden="true" />
              External Services Involved
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              <strong>NIH MedlinePlus</strong> receives only public topic search terms entered in
              the Health Library. <strong>OpenStreetMap (Nominatim &amp; Overpass)</strong> (or
              Google Places if configured) receives rounded approximate coordinates (~110 m) or
              manual search queries on Care Navigation. <strong>Google Gemini</strong> (if
              configured) receives only general health education questions—never assessment records.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 sm:col-span-2">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-teal-700" aria-hidden="true" />
              Geolocation &amp; Retention Policy
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Location permission is requested only on the Healthcare Navigation page. Coordinates
              are rounded to 3 decimal places (~110 m) before querying the backend, cached briefly
              on the server solely by approximate area (2–15 minutes) to respect mapping-provider
              policies, and never persisted in browser storage or user profiles. MediSense AI does
              not claim HIPAA, GDPR, or DPDP Act regulatory certification without independent legal
              review.
            </p>
          </div>
        </div>
      </section>

      {/* Minors & Under-18 Notice */}
      <section className="clinical-card p-6 space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Users Under 18 (Minors)
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          If you are under 18, please use MediSense AI only with a parent, legal guardian, or
          qualified healthcare professional. Pediatric symptoms can escalate rapidly and require
          specialized clinical evaluation; under-18 pathways in this application remain pending
          pediatric clinical and legal privacy review.
        </p>
      </section>

      {/* Terms of Use & Support */}
      <section className="clinical-card p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Terms of Use &amp; Feedback
        </h2>
        <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
          <li>
            You agree to use MediSense AI solely for general health education, symptom organization,
            and consultation preparation—never as a substitute for emergency or medical care.
          </li>
          <li>
            Hospital and clinic listings come from third-party mapping providers (OpenStreetMap /
            Google Places) and may be incomplete or outdated; confirm operating hours and emergency
            capability directly with the facility.
          </li>
          <li>
            To report a software bug or incorrect directory behaviour (do not share personal medical
            information), open an issue on the project repository:{' '}
            <a
              href="https://github.com/Ansh339412/Medisense-Ai/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-teal-800 hover:underline"
            >
              GitHub Issue Tracker
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            .
          </li>
        </ul>
      </section>

      {/* Deterministic Emergency Rule Registry */}
      <section className="clinical-card p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-700" aria-hidden="true" />
          Deterministic Emergency Rule Registry ({EMERGENCY_RULE_REGISTRY.length} Active Rules)
        </h2>
        <p className="text-xs text-slate-600">
          These rules run locally and synchronously with zero dependency on external AI services.
          All rules remain pending formal clinical approval:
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
