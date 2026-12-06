import { AlertOctagon, PhoneCall, RotateCcw, ShieldAlert } from 'lucide-react';
import { COUNTRIES, getCountryConfig } from '../data/countries';
import type { TriggeredWarningSign } from '../types/assessment';

interface EmergencyGuidanceScreenProps {
  countryCode: string;
  onChangeCountry: (code: string) => void;
  warnings: TriggeredWarningSign[];
  onReset: () => void;
}

export function EmergencyGuidanceScreen({
  countryCode,
  onChangeCountry,
  warnings,
  onReset,
}: EmergencyGuidanceScreenProps) {
  const country = getCountryConfig(countryCode);

  return (
    <section
      role="alert"
      aria-live="assertive"
      className="max-w-3xl mx-auto px-4 sm:px-6 py-10"
      data-testid="emergency-guidance-screen"
    >
      <div className="bg-white border-2 border-red-700 rounded-lg overflow-hidden">
        {/* High-contrast emergency header */}
        <div className="bg-red-700 text-white px-6 py-5 flex items-start gap-4">
          <AlertOctagon className="w-7 h-7 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-red-100">
              EMERGENCY • IMMEDIATE ACTION REQUIRED
            </p>
            <h1 className="text-2xl font-bold mt-1 text-white">
              Seek Emergency Medical Assistance Now
            </h1>
            <p className="text-sm text-red-50 mt-1.5 leading-relaxed">
              The assessment has been stopped because a predefined emergency warning rule was
              triggered. Contact emergency services directly right now.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Explicit Non-Dispatch Disclosure */}
          <div className="bg-slate-900 text-white rounded-md px-4 py-3 text-xs sm:text-sm leading-relaxed">
            <strong>Important:</strong> MediSense AI is a health-information platform. It{' '}
            <strong>cannot dispatch an ambulance or contact emergency services</strong> on your
            behalf. You must place the emergency call yourself or ask someone nearby to call.
          </div>

          {/* Emergency Numbers */}
          <div className="bg-red-50 border border-red-200 rounded-md p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-red-950 flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-red-700" aria-hidden="true" />
                Emergency Numbers — {country.name}
              </h2>
              <select
                aria-label="Change emergency country"
                value={countryCode}
                onChange={(e) => onChangeCountry(e.target.value)}
                className="bg-white border border-red-300 rounded px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white border border-red-200 rounded-md p-4">
                {/^\d[\d\s-]*$/.test(country.primaryEmergency.number) ? (
                  <a
                    href={`tel:${country.primaryEmergency.number.replace(/\s+/g, '')}`}
                    className="text-2xl font-bold text-red-700 hover:underline tracking-tight inline-block tabular-nums"
                  >
                    {country.primaryEmergency.number}
                  </a>
                ) : (
                  <div className="text-2xl font-bold text-red-700 tracking-tight">
                    {country.primaryEmergency.number}
                  </div>
                )}
                <div className="font-semibold text-sm text-slate-900 mt-0.5">
                  {country.primaryEmergency.label}
                </div>
                <p className="text-xs text-slate-600 mt-1">{country.primaryEmergency.description}</p>
              </div>

              {country.secondaryContacts.map((contact) => (
                <div key={contact.number} className="bg-white border border-red-200 rounded-md p-4">
                  {/^\d[\d\s-]*$/.test(contact.number) ? (
                    <a
                      href={`tel:${contact.number.replace(/\s+/g, '')}`}
                      className="text-2xl font-bold text-red-700 hover:underline tracking-tight inline-block tabular-nums"
                    >
                      {contact.number}
                    </a>
                  ) : (
                    <div className="text-2xl font-bold text-red-700 tracking-tight">
                      {contact.number}
                    </div>
                  )}
                  <div className="font-semibold text-sm text-slate-900 mt-0.5">
                    {contact.label}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{contact.description}</p>
                </div>
              ))}
            </div>

            {country.code === 'IN' && (
              <p className="text-[11px] text-red-900/80 mt-3">
                Official Government of India references: Emergency Response Support System (112.gov.in)
                and National Health Mission National Ambulance Service (102).
              </p>
            )}
          </div>

          {/* Why this escalation triggered */}
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <ShieldAlert className="w-4 h-4 text-red-700" aria-hidden="true" />
              Triggered Safety Rule(s)
            </h2>
            <div className="space-y-3">
              {warnings.map((warning) => (
                <div
                  key={warning.ruleId}
                  className="border border-slate-200 rounded-md p-4 bg-slate-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 text-sm">{warning.title}</span>
                    <code className="text-[11px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                      {warning.ruleId}
                    </code>
                  </div>
                  <p className="text-xs font-medium text-red-700 mt-1">{warning.matchedInput}</p>
                  <p className="text-sm text-slate-700 mt-2">{warning.reason}</p>
                  <p className="text-sm font-medium text-slate-900 mt-2">
                    Immediate step: {warning.immediateAction}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer note & Reset */}
          <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-slate-600 max-w-lg">
              Triggered by the deterministic local safety engine with zero AI dependency. AI
              cannot override or downgrade emergency alerts.
            </p>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Clear Session & Start Over
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
