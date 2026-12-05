import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Building2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Navigation,
  PhoneCall,
  Search,
  Stethoscope,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAssessment } from '../context/AssessmentContext';
import { getCountryConfig } from '../data/countries';
import { fetchNearbyHospitals } from '../services/api';
import type { HospitalSearchResponse } from '../types/assessment';

const PRESET_AREAS = ['Talwara', 'Mukerian', 'Hoshiarpur'];
const RADIUS_OPTIONS = [5, 10, 25, 50];

const CARE_CATEGORIES = [
  {
    title: 'Emergency Medical Services / Emergency Department',
    urgency: 'Immediate',
    icon: AlertOctagon,
    whenToUse:
      'Life-threatening or sudden severe symptoms: severe breathing trouble, crushing chest pain, stroke signs, seizure, stiff neck with fever, unconsciousness, heavy bleeding, suspected overdose, or severe allergic reaction.',
    action: 'Call your local emergency number immediately rather than driving yourself.',
  },
  {
    title: 'Urgent Care Clinic / Same-Day Acute Care',
    urgency: 'Same Day',
    icon: Clock,
    whenToUse:
      'Significant symptoms needing prompt same-day evaluation that are not immediately life-threatening, such as persistent high fever, inability to keep fluids down, or worsening localized pain.',
    action: 'Visit a licensed hospital outpatient acute desk or urgent care clinic.',
  },
  {
    title: 'Primary Care / General Physician',
    urgency: '1 – 7 Days',
    icon: Stethoscope,
    whenToUse:
      'Mild-to-moderate or persistent symptoms, routine follow-ups, preventive screening, and chronic condition management.',
    action: 'Schedule an appointment and bring your structured consultation PDF.',
  },
  {
    title: 'Licensed Telehealth Consultation',
    urgency: 'Remote Review',
    icon: Video,
    whenToUse:
      'Initial review of mild symptoms or determining whether an in-person examination is necessary.',
    action: 'Use verified national or accredited telehealth services (e.g., eSanjeevani in India).',
  },
];

export function HealthcareNavigationPage() {
  const { assessment } = useAssessment();
  const country = getCountryConfig(assessment.countryCode);

  const [locationQuery, setLocationQuery] = useState('Talwara');
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [loading, setLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [directoryData, setDirectoryData] = useState<HospitalSearchResponse | null>(null);
  const [focusedCoords, setFocusedCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: 31.95,
    lng: 75.8667,
    label: 'Talwara, Punjab, India',
  });

  const runHospitalSearch = async (params: {
    location?: string;
    lat?: number;
    lng?: number;
    radius: number;
  }) => {
    setLoading(true);
    setSearchError('');
    try {
      const result = await fetchNearbyHospitals({
        location: params.location,
        lat: params.lat,
        lng: params.lng,
        radiusKm: params.radius,
      });
      setDirectoryData(result);
      setFocusedCoords({
        lat: result.center.lat,
        lng: result.center.lng,
        label: result.locationLabel,
      });
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to query hospital directory right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runHospitalSearch({ location: 'Talwara', radius: 25 });
  }, []);

  const handleUseBrowserLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable. Please select or type a town/city manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void runHospitalSearch({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          radius: radiusKm,
        });
      },
      () => {
        setGeoError('Location permission denied or unavailable. Use manual location search below.');
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Care Pathways & Verified Hospital Discovery
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Healthcare Navigation</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Understand appropriate care levels and search real, map-sourced hospitals around
            Talwara, Mukerian, Hoshiarpur, or any location.
          </p>
        </div>
        <Link
          to="/consultation"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          Prepare Consultation Summary
        </Link>
      </div>

      {/* Emergency Contact Strip */}
      <div className="bg-slate-900 text-white rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <PhoneCall className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-base text-white">
              Emergency Contacts — {country.name}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Primary: <strong className="text-teal-300 tabular-nums">{country.primaryEmergency.number}</strong>{' '}
              ({country.primaryEmergency.label})
              {country.secondaryContacts.map((c) => (
                <span key={c.number}>
                  {' '}
                  • <strong className="text-teal-300 tabular-nums">{c.number}</strong> ({c.label})
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>

      {/* Real Hospital Discovery Section */}
      <section className="clinical-card p-6 space-y-5" aria-labelledby="hospital-directory-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-teal-700" aria-hidden="true" />
            <h2 id="hospital-directory-heading" className="text-lg font-bold text-slate-900">
              Nearby Hospital Discovery (Live Map Data)
            </h2>
          </div>
          <Badge variant="routine">OpenStreetMap / Google Maps Verified</Badge>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Facilities are retrieved directly from verified mapping data (OpenStreetMap Overpass API
          or server-configured Google Places). MediSense AI never invents hospital names, phone
          numbers, or 24-hour emergency availability—always confirm emergency hours by phone.
        </p>

        {/* Search Controls */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (locationQuery.trim().length >= 2) {
              void runHospitalSearch({ location: locationQuery, radius: radiusKm });
            }
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <div className="md:col-span-6 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search town or city for nearby hospitals"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Enter town or city (e.g. Talwara, Mukerian, Hoshiarpur)..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Search radius in kilometers"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {RADIUS_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  Within {r} km
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="w-4 h-4" aria-hidden="true" />
              )}
              Search
            </Button>
            <Button variant="secondary" onClick={handleUseBrowserLocation} title="Use browser location">
              <Navigation className="w-4 h-4" aria-hidden="true" />
              Locate
            </Button>
          </div>
        </form>

        {/* Initial Search Area Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Initial focus areas:</span>
          {PRESET_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => {
                setLocationQuery(area);
                void runHospitalSearch({ location: area, radius: radiusKm });
              }}
              className={`px-3 py-1 rounded-md border font-medium transition-colors cursor-pointer ${
                locationQuery.toLowerCase() === area.toLowerCase()
                  ? 'bg-teal-50 border-teal-600 text-teal-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {area}
            </button>
          ))}
        </div>

        {geoError && (
          <Alert tone="neutral" role="status">
            {geoError}
          </Alert>
        )}

        {searchError && (
          <Alert tone="caution" role="alert" title="Hospital Search Error">
            {searchError}
          </Alert>
        )}

        {/* Loading State */}
        {loading && (
          <div className="py-8 text-center text-sm text-slate-600 space-y-2" aria-live="polite">
            <Loader2 className="w-6 h-6 text-teal-700 animate-spin mx-auto" aria-hidden="true" />
            <p>Querying verified mapping provider for facilities near {locationQuery}...</p>
          </div>
        )}

        {/* Fallback / Offline State */}
        {!loading && directoryData?.fallback && (
          <Alert tone="caution" role="status" title="Live Hospital Directory Unavailable">
            <p>{directoryData.message}</p>
            <a
              href={`https://www.google.com/maps/search/hospitals+near+${encodeURIComponent(
                locationQuery || 'Talwara Punjab'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 font-semibold text-teal-900 hover:underline"
            >
              Open Google Maps directly
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </Alert>
        )}

        {/* Empty Results */}
        {!loading && directoryData && !directoryData.fallback && directoryData.hospitals.length === 0 && (
          <div className="border border-slate-200 rounded-md p-6 text-center text-sm text-slate-600">
            No hospitals or clinics found within {directoryData.radiusKm} km of{' '}
            <strong>{directoryData.locationLabel}</strong> in OpenStreetMap. Try expanding the
            radius to 25–50 km.
          </div>
        )}

        {/* Embedded Interactive OpenStreetMap View */}
        <div className="border border-slate-200 rounded-md overflow-hidden bg-slate-50">
          <iframe
            title={`Map centered on ${focusedCoords.label}`}
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${(
              focusedCoords.lng - 0.12
            ).toFixed(4)}%2C${(focusedCoords.lat - 0.08).toFixed(4)}%2C${(
              focusedCoords.lng + 0.12
            ).toFixed(4)}%2C${(focusedCoords.lat + 0.08).toFixed(4)}&layer=mapnik&marker=${focusedCoords.lat.toFixed(
              5
            )}%2C${focusedCoords.lng.toFixed(5)}`}
            className="w-full h-64 sm:h-72 border-0"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <div className="px-3 py-1.5 text-[11px] text-slate-600 flex items-center justify-between border-t border-slate-200 bg-white">
            <span>Map pin: {focusedCoords.label}</span>
            <a
              href={`https://www.openstreetmap.org/?mlat=${focusedCoords.lat}&mlon=${focusedCoords.lng}#map=13/${focusedCoords.lat}/${focusedCoords.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-800 font-semibold hover:underline"
            >
              Open full map ↗
            </a>
          </div>
        </div>

        {/* Verified Hospital Results */}
        {!loading && directoryData && directoryData.hospitals.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Showing <strong>{directoryData.hospitals.length}</strong> facilities near{' '}
                <strong>{directoryData.locationLabel}</strong> (within {directoryData.radiusKm} km)
              </span>
              <span className="tabular-nums">
                Source: {directoryData.sourceAttribution} • Updated{' '}
                {new Date(directoryData.retrievedAt).toLocaleDateString()}
              </span>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
              {directoryData.hospitals.map((h) => (
                <article key={h.id} className="p-4 bg-white space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900 text-sm sm:text-base">
                        {h.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{h.address}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="neutral" className="tabular-nums">
                        {h.distanceKm} km
                      </Badge>
                      <button
                        type="button"
                        onClick={() =>
                          setFocusedCoords({
                            lat: h.coordinates.lat,
                            lng: h.coordinates.lng,
                            label: h.name,
                          })
                        }
                        className="text-xs font-semibold text-slate-700 hover:text-teal-800 cursor-pointer"
                      >
                        Show on map
                      </button>
                      <a
                        href={h.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
                      >
                        Directions
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="tabular-nums">
                      Coords: {h.coordinates.lat.toFixed(4)}, {h.coordinates.lng.toFixed(4)}
                    </span>
                    <span>
                      Phone:{' '}
                      {h.contactPhone ? (
                        <a href={`tel:${h.contactPhone}`} className="font-medium text-teal-800 hover:underline">
                          {h.contactPhone}
                        </a>
                      ) : (
                        'Not listed in map record'
                      )}
                    </span>
                    <span>
                      Emergency service:{' '}
                      <strong>
                        {h.emergencyServiceStatus === 'reported_yes'
                          ? 'Tagged emergency=yes (confirm hours by phone)'
                          : h.emergencyServiceStatus === 'reported_no'
                            ? 'Tagged emergency=no'
                            : 'Unverified — confirm directly'}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="routine">
                        {h.verificationStatus === 'google_places_verified'
                          ? 'Google Places'
                          : 'OpenStreetMap Record'}
                      </Badge>
                      {h.specialties.map((spec) => (
                        <Badge key={spec} variant="neutral">
                          {spec}
                        </Badge>
                      ))}
                    </div>
                    <span className="tabular-nums">
                      Record date: {new Date(h.lastUpdated).toLocaleDateString()}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Care Level Guide */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Care Level Guide</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CARE_CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="clinical-card p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                    <h3 className="font-semibold text-slate-900 text-sm">{item.title}</h3>
                  </div>
                  <Badge variant="neutral">{item.urgency}</Badge>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.whenToUse}
                </p>
                <p className="text-xs font-medium text-slate-800">{item.action}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
