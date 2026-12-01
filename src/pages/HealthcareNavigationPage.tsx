import {
  AlertOctagon,
  Building2,
  Clock,
  FileText,
  Info,
  PhoneCall,
  Stethoscope,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAssessment } from '../context/AssessmentContext';
import { getCountryConfig } from '../data/countries';

const CARE_CATEGORIES = [
  {
    title: 'Emergency Medical Services / Emergency Department',
    urgency: 'Immediate',
    icon: AlertOctagon,
    accent: 'border-red-200 bg-red-50/40',
    whenToUse:
      'Life-threatening or sudden severe symptoms: severe breathing trouble, crushing chest pain, stroke signs (face drooping, one-sided weakness, speech trouble), unconsciousness, heavy bleeding, or severe allergic reaction.',
    action: 'Call your local emergency number immediately rather than driving yourself.',
  },
  {
    title: 'Urgent Care Clinic / Same-Day Acute Care',
    urgency: 'Same Day',
    icon: Clock,
    accent: 'border-amber-200 bg-amber-50/40',
    whenToUse:
      'Significant symptoms that need prompt same-day attention but are not life-threatening, such as persistent high fever, inability to keep fluids down, worsening localized pain, or minor injuries.',
    action: 'Visit a licensed urgent care clinic or hospital outpatient acute care desk.',
  },
  {
    title: 'Primary Care / General Physician',
    urgency: '1 – 7 Days',
    icon: Stethoscope,
    accent: 'border-teal-200 bg-teal-50/40',
    whenToUse:
      'Ongoing, mild-to-moderate, or recurring symptoms, preventive screenings, medication reviews, and long-term condition management.',
    action: 'Book an appointment and bring your structured consultation summary.',
  },
  {
    title: 'Licensed Telehealth Consultation',
    urgency: 'Convenient Triage / Follow-Up',
    icon: Video,
    accent: 'border-cyan-200 bg-cyan-50/40',
    whenToUse:
      'Initial discussion of mild symptoms, follow-up questions, or determining whether an in-person examination is required.',
    action: 'Use verified national or accredited telehealth providers (e.g., eSanjeevani in India).',
  },
];

const DEMO_SERVICE_DIRECTORY = [
  {
    category: 'Primary Care & Family Medicine (Demonstration Entry)',
    scope: 'Routine checkups, symptom evaluation, referrals, and preventive health.',
    availability: 'Demonstration placeholder — verify real clinics via official health portals.',
  },
  {
    category: '24/7 Hospital Emergency Department (Demonstration Entry)',
    scope: 'Acute cardiac, respiratory, neurological, and trauma emergencies.',
    availability: 'Demonstration placeholder — in an emergency, dial your local emergency number.',
  },
  {
    category: 'Community Health Center / Outpatient Clinic (Demonstration Entry)',
    scope: 'Same-day general medical care, basic diagnostics, and immunizations.',
    availability: 'Demonstration placeholder — confirm hours with local public health services.',
  },
];

export function HealthcareNavigationPage() {
  const { assessment } = useAssessment();
  const country = getCountryConfig(assessment.countryCode);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Care Pathways & Service Guide
          </p>
          <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">Healthcare Navigation</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Understand when professional medical evaluation is appropriate and which type of
            healthcare service typically fits different situations.
          </p>
        </div>
        <Link
          to="/consultation"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132D52] text-white text-sm font-semibold"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          Prepare Consultation Summary
        </Link>
      </div>

      {/* Configured Emergency Contact Card */}
      <div className="clinical-card p-5 bg-[#0B1F3A] text-white border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <PhoneCall className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-base">
              Active Emergency Contacts for {country.name}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Primary Emergency: <strong className="text-teal-300">{country.primaryEmergency.number}</strong>{' '}
              ({country.primaryEmergency.label})
              {country.secondaryContacts.map((c) => (
                <span key={c.number}>
                  {' '}• <strong className="text-teal-300">{c.number}</strong> ({c.label})
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>

      {/* Care Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {CARE_CATEGORIES.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className={`clinical-card p-6 space-y-3 border ${item.accent}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Icon className="w-5 h-5 text-[#0B1F3A] shrink-0" aria-hidden="true" />
                  <h2 className="font-semibold text-[#0B1F3A] text-base">{item.title}</h2>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 shrink-0">
                  {item.urgency}
                </span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{item.whenToUse}</p>
              <p className="text-xs font-medium text-[#0B1F3A] pt-1">Guidance: {item.action}</p>
            </div>
          );
        })}
      </div>

      {/* Clearly Labeled Demonstration Directory */}
      <div className="clinical-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-teal-700" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#0B1F3A]">
              Healthcare Service Categories (Demonstration Directory)
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
            Demonstration Only — No Fabricated Clinics
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 flex items-start gap-2">
          <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            MediSense AI intentionally does <strong>not</strong> fabricate doctor profiles,
            hospital ratings, street addresses, or live appointment availability. Use your national
            or regional health directory to verify licensed providers near you.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEMO_SERVICE_DIRECTORY.map((entry) => (
            <div key={entry.category} className="border border-slate-200 rounded-lg p-4 bg-white">
              <div className="font-semibold text-sm text-[#0B1F3A]">{entry.category}</div>
              <p className="text-xs text-slate-600 mt-1.5">{entry.scope}</p>
              <p className="text-[11px] text-slate-500 mt-2 italic">{entry.availability}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
