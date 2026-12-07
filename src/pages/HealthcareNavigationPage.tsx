import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Building2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Lock,
  MapPin,
  Navigation,
  PhoneCall,
  RefreshCw,
  Search,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAssessment } from '../context/AssessmentContext';
import { getCountryConfig } from '../data/countries';
import { fetchNearbyHospitals } from '../services/api';
import type { HospitalRecord, HospitalSearchResponse } from '../types/assessment';

const HospitalMap = lazy(() =>
  import('../components/HospitalMap').then((m) => ({ default: m.HospitalMap }))
);

const RADIUS_OPTIONS = [5, 10, 25, 50];

type GeolocationStatus =
  | 'detecting'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'timeout'
  | 'unsupported'
  | 'manual';

const CARE_CATEGORIES = [
  {
    title: 'Emergency Medical Services / Emergency Department',
    urgency: 'Immediate',
    icon: AlertOctagon,
    whenToUse:
      'Life-threatening or sudden severe symptoms: severe breathing trouble, crushing chest pain, stroke signs, seizure, stiff neck with fever, unconsciousness, heavy bleeding, suspected overdose, or severe allergic reaction.',
    action: 'Call your local emergency number directly rather than relying on hospital search.',
  },
  {
    title: 'Urgent Care / Same-Day Acute Care',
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
    action: 'Use verified national or accredited telehealth services.',
  },
];

function FacilityCard({
  facility,
  isSelected,
  onSelect,
}: {
  facility: HospitalRecord;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <article
      className={`p-4 transition-colors ${
        isSelected ? 'bg-teal-50/50 ring-1 ring-inset ring-teal-600' : 'bg-white'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold text-slate-900 text-sm sm:text-base">{facility.name}</h4>
            <Badge variant={facility.facilityGroup === 'hospital' ? 'routine' : 'neutral'}>
              {facility.categoryLabel}
            </Badge>
          </div>
          <p className="text-xs text-slate-600 flex items-start gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{facility.address}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Badge variant="neutral" className="tabular-nums">
            ~{facility.distanceKm} km
          </Badge>
          <button
            type="button"
            onClick={onSelect}
            className="text-xs font-semibold text-slate-700 hover:text-teal-800 cursor-pointer"
          >
            Focus on map
          </button>
          <a
            href={facility.directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
          >
            Directions
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
        <span>
          Phone:{' '}
          {facility.contactPhone ? (
            <a
              href={`tel:${facility.contactPhone}`}
              className="font-medium text-teal-800 hover:underline tabular-nums"
            >
              {facility.contactPhone}
            </a>
          ) : (
            <span className="text-slate-500">Contact information not listed</span>
          )}
        </span>

        {facility.website && (
          <a
            href={facility.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-teal-800 hover:underline"
          >
            <Globe className="w-3 h-3" aria-hidden="true" />
            Website
          </a>
        )}

        <span>
          Emergency:{' '}
          <strong>
            {facility.emergencyServiceStatus === 'reported_yes'
              ? 'Emergency availability reported (confirm by phone)'
              : facility.emergencyServiceStatus === 'reported_no'
                ? 'Not reported as an emergency facility'
                : 'Emergency availability unverified'}
          </strong>
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>
            {facility.listingSource === 'google_places'
              ? 'Google Places listing'
              : 'OpenStreetMap listing'}
          </span>
          {facility.specialties.length > 0 && (
            <span>• Specialties: {facility.specialties.join(', ')}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {facility.lastUpdated && (
            <span className="tabular-nums">
              Source updated: {new Date(facility.lastUpdated).toLocaleDateString()}
            </span>
          )}
          <a
            href={`https://www.openstreetmap.org/note/new#map=16/${facility.coordinates.lat}/${facility.coordinates.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-600 hover:text-teal-800 underline"
          >
            Report incorrect listing
          </a>
        </div>
      </div>
    </article>
  );
}

export function HealthcareNavigationPage() {
  const { assessment } = useAssessment();
  const country = getCountryConfig(assessment.countryCode);

  const [geoStatus, setGeoStatus] = useState<GeolocationStatus>('detecting');
  const [activeCoords, setActiveCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [activeManualQuery, setActiveManualQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState<number>(10);

  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [directoryData, setDirectoryData] = useState<HospitalSearchResponse | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);

  const didAutoDetectRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  const executeSearch = useCallback(
    async (params: { lat?: number; lng?: number; location?: string; radius: number }) => {
      // Cancel any in-flight request so stale responses never overwrite newer results
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setSearchError('');
      setSelectedFacilityId(null);

      try {
        const result = await fetchNearbyHospitals(
          {
            lat: params.lat,
            lng: params.lng,
            location: params.location,
            countryCode: params.location ? assessment.countryCode : undefined,
            radiusKm: params.radius,
          },
          controller.signal
        );
        if (controller.signal.aborted) return;
        setDirectoryData(result);
      } catch (err) {
        if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setSearchError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve nearby healthcare facilities right now.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [assessment.countryCode]
  );

  const requestBrowserLocation = useCallback(
    (targetRadius: number) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGeoStatus('unsupported');
        return;
      }

      setGeoStatus('detecting');
      setSearchError('');

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setGeoStatus('granted');
          setActiveCoords(coords);
          setActiveManualQuery('');
          void executeSearch({ lat: coords.lat, lng: coords.lng, radius: targetRadius });
        },
        (error) => {
          setActiveCoords(null);
          if (error.code === error.PERMISSION_DENIED) {
            setGeoStatus('denied');
          } else if (error.code === error.TIMEOUT) {
            setGeoStatus('timeout');
          } else {
            setGeoStatus('unavailable');
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 10_000,
          maximumAge: 120_000,
        }
      );
    },
    [executeSearch]
  );

  // Automatic location detection ONCE when entering Healthcare Navigation
  useEffect(() => {
    if (didAutoDetectRef.current) return;
    didAutoDetectRef.current = true;
    requestBrowserLocation(10);

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [requestBrowserLocation]);

  const handleRadiusChange = (nextRadius: number) => {
    setRadiusKm(nextRadius);
    if (activeCoords) {
      void executeSearch({ lat: activeCoords.lat, lng: activeCoords.lng, radius: nextRadius });
    } else if (activeManualQuery) {
      void executeSearch({ location: activeManualQuery, radius: nextRadius });
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualInput.trim();
    if (trimmed.length < 2) {
      setSearchError('Enter a locality, town, city, or postal code (at least 2 characters).');
      return;
    }
    setActiveCoords(null);
    setActiveManualQuery(trimmed);
    setGeoStatus('manual');
    void executeSearch({ location: trimmed, radius: radiusKm });
  };

  const handleClearLocationAndSearch = () => {
    abortControllerRef.current?.abort();
    setActiveCoords(null);
    setActiveManualQuery('');
    setManualInput('');
    setDirectoryData(null);
    setSelectedFacilityId(null);
    setSearchError('');
    setGeoStatus('manual');
    manualInputRef.current?.focus();
  };

  const hospitalsOnly = (directoryData?.hospitals ?? []).filter(
    (f) => f.facilityGroup === 'hospital'
  );
  const clinicsAndOther = (directoryData?.hospitals ?? []).filter(
    (f) => f.facilityGroup === 'clinic_or_other'
  );

  const detectedLabel = directoryData?.resolvedLocation?.displayLabel ?? directoryData?.locationLabel;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Location-Aware Care Pathways
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Healthcare Navigation</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Find nearby hospitals and clinics using your current location or any manual address,
            and review which level of medical care fits your situation.
          </p>
        </div>
        <Link
          to="/consultation"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          Consultation Summary
        </Link>
      </div>

      {/* Nearby Emergency Access — Always Prominent */}
      <div
        role="region"
        aria-label="Emergency medical contacts"
        className="bg-red-50 border border-red-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <PhoneCall className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <h2 className="font-bold text-red-950">
              Life-Threatening Emergency? Call Emergency Services Directly
            </h2>
            <p className="text-xs sm:text-sm text-red-900 leading-relaxed">
              Do not rely on hospital search during an emergency. A map listing does not confirm
              an open emergency department. In <strong>{country.name}</strong>, dial{' '}
              <a
                href={`tel:${country.primaryEmergency.number.replace(/\s+/g, '')}`}
                className="font-bold underline tabular-nums"
              >
                {country.primaryEmergency.number}
              </a>{' '}
              ({country.primaryEmergency.label})
              {country.secondaryContacts.map((c) => (
                <span key={c.number}>
                  {' '}
                  or{' '}
                  <a
                    href={`tel:${c.number.replace(/\s+/g, '')}`}
                    className="font-bold underline tabular-nums"
                  >
                    {c.number}
                  </a>{' '}
                  ({c.label})
                </span>
              ))}
              .
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 1: Location Header & Privacy Notice */}
      <section className="clinical-card p-5 sm:p-6 space-y-4" aria-labelledby="location-header-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="location-header-title" className="text-base font-bold text-slate-900">
                {geoStatus === 'detecting' && 'Detecting your approximate location...'}
                {geoStatus === 'granted' &&
                  (detectedLabel
                    ? `Searching around ${detectedLabel}`
                    : 'Searching around your approximate location')}
                {geoStatus === 'manual' &&
                  (detectedLabel
                    ? `Searching around ${detectedLabel}`
                    : 'Enter a location to find nearby healthcare facilities')}
                {geoStatus === 'denied' && 'Location permission denied'}
                {geoStatus === 'unavailable' && 'Unable to determine device location'}
                {geoStatus === 'timeout' && 'Location detection timed out'}
                {geoStatus === 'unsupported' && 'Browser geolocation unavailable'}
              </h2>
              <Badge
                variant={
                  geoStatus === 'granted'
                    ? 'routine'
                    : geoStatus === 'detecting'
                      ? 'neutral'
                      : geoStatus === 'manual'
                        ? 'neutral'
                        : 'urgent'
                }
              >
                {geoStatus === 'detecting'
                  ? 'Detecting'
                  : geoStatus === 'granted'
                    ? 'Current Location'
                    : geoStatus === 'manual'
                      ? 'Manual Location'
                      : 'Action Needed'}
              </Badge>
            </div>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-teal-700 shrink-0" aria-hidden="true" />
              Location is used only to search nearby facilities, rounded to ~110 m before querying,
              and never stored in browser storage, cookies, or profiles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => requestBrowserLocation(radiusKm)}
              disabled={geoStatus === 'detecting'}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${geoStatus === 'detecting' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {geoStatus === 'granted' ? 'Refresh Location' : 'Retry Location'}
            </Button>
            {(activeCoords || activeManualQuery || directoryData) && (
              <Button variant="subtle" size="sm" onClick={handleClearLocationAndSearch}>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Change / Clear Location
              </Button>
            )}
          </div>
        </div>

        {/* Geolocation Permission / Error States */}
        {geoStatus === 'denied' && (
          <Alert tone="caution" role="status" title="Location Access Was Denied">
            <p className="text-xs leading-relaxed">
              MediSense AI will not prompt you again automatically. You can search manually by
              locality, city, or postal code below. To re-enable automatic detection later, click
              the lock/site-settings icon in your browser address bar, set{' '}
              <strong>Location</strong> to <strong>Allow</strong>, and click{' '}
              <strong>Retry Location</strong>.
            </p>
          </Alert>
        )}

        {geoStatus === 'unavailable' && (
          <Alert tone="neutral" role="status" title="Device Location Unavailable">
            <p className="text-xs">
              Your device could not determine its position. Enter your locality, town, city, or
              postal code below to search manually.
            </p>
          </Alert>
        )}

        {geoStatus === 'timeout' && (
          <Alert tone="caution" role="status" title="Location Request Timed Out">
            <p className="text-xs">
              Obtaining your location took longer than expected. Click{' '}
              <strong>Retry Location</strong> or search manually below.
            </p>
          </Alert>
        )}

        {geoStatus === 'unsupported' && (
          <Alert tone="neutral" role="status" title="Geolocation Not Supported">
            <p className="text-xs">
              This browser does not support automatic location detection. Use manual location
              search below.
            </p>
          </Alert>
        )}

        {/* SECTION 2: Search Controls */}
        <form onSubmit={handleManualSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-6 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              ref={manualInputRef}
              type="text"
              aria-label="Search by locality, neighbourhood, town, city or postcode"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Search locality, town, city, or postal code..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Search radius"
              value={radiusKm}
              onChange={(e) => handleRadiusChange(Number(e.target.value))}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {RADIUS_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  Within {r} km
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="w-4 h-4" aria-hidden="true" />
              )}
              Search
            </Button>
            <Button
              variant="secondary"
              onClick={() => requestBrowserLocation(radiusKm)}
              disabled={geoStatus === 'detecting' || loading}
              title="Use current device location"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              Use Current
            </Button>
          </div>
        </form>
      </section>

      {/* Error / Detecting / Searching / Result States */}
      {searchError && (
        <Alert tone="caution" role="alert" title="Search Notice">
          {searchError}
        </Alert>
      )}

      {(geoStatus === 'detecting' || loading) && (
        <div
          className="clinical-card p-8 text-center space-y-2 text-sm text-slate-600"
          aria-live="polite"
          data-testid="hospital-loading-state"
        >
          <Loader2 className="w-6 h-6 text-teal-700 animate-spin mx-auto" aria-hidden="true" />
          <p>
            {geoStatus === 'detecting'
              ? 'Requesting browser location permission to find nearby healthcare facilities...'
              : `Searching mapping records within ${radiusKm} km...`}
          </p>
        </div>
      )}

      {/* Ambiguous Location Confirmation State */}
      {!loading &&
        directoryData?.ambiguousLocations &&
        directoryData.ambiguousLocations.length > 1 && (
          <div className="clinical-card p-5 space-y-3 border-amber-300 bg-amber-50/40" role="region" aria-label="Confirm location">
            <h3 className="font-semibold text-slate-900 text-sm">
              Multiple locations matched &ldquo;{directoryData.locationLabel}&rdquo; — select the
              correct locality:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {directoryData.ambiguousLocations.map((cand) => (
                <button
                  key={`${cand.lat}-${cand.lng}`}
                  type="button"
                  onClick={() => {
                    setActiveCoords({ lat: cand.lat, lng: cand.lng });
                    setActiveManualQuery('');
                    setGeoStatus('manual');
                    void executeSearch({ lat: cand.lat, lng: cand.lng, radius: radiusKm });
                  }}
                  className="text-left px-3.5 py-2.5 rounded-md border border-slate-300 bg-white hover:border-teal-600 hover:bg-teal-50/40 text-xs sm:text-sm font-medium text-slate-900 cursor-pointer"
                >
                  {cand.displayLabel}
                </button>
              ))}
            </div>
          </div>
        )}

      {/* Invalid Location State */}
      {!loading && directoryData?.invalidLocation && (
        <Alert tone="caution" role="status" title="Location Not Found">
          <p className="text-xs sm:text-sm">{directoryData.message}</p>
        </Alert>
      )}

      {/* API Unavailable / Offline Fallback State */}
      {!loading && directoryData?.fallback && (
        <Alert tone="caution" role="status" title="Nearby Healthcare Directory Unavailable">
          <p className="text-xs sm:text-sm">{directoryData.message}</p>
          <a
            href={`https://www.google.com/maps/search/hospitals+near+${encodeURIComponent(
              activeManualQuery || detectedLabel || 'me'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-teal-900 hover:underline"
          >
            Open external map search
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </Alert>
      )}

      {/* SECTION 3: Interactive Leaflet Map (shown whenever we have a resolved search center) */}
      {!loading && directoryData?.center && (
        <section className="space-y-2" aria-label="Interactive facility map">
          <Suspense
            fallback={
              <div className="clinical-card h-72 flex items-center justify-center text-sm text-slate-500">
                Loading interactive map...
              </div>
            }
          >
            <HospitalMap
              center={directoryData.center}
              locationLabel={directoryData.resolvedLocation.displayLabel}
              radiusKm={directoryData.radiusKm}
              facilities={directoryData.hospitals}
              selectedFacilityId={selectedFacilityId}
              onSelectFacility={(id) => setSelectedFacilityId(id)}
            />
          </Suspense>
        </section>
      )}

      {/* Empty Results State */}
      {!loading &&
        directoryData &&
        !directoryData.fallback &&
        !directoryData.invalidLocation &&
        !(directoryData.ambiguousLocations && directoryData.ambiguousLocations.length > 1) &&
        directoryData.hospitals.length === 0 && (
          <div className="clinical-card p-6 text-center space-y-3">
            <Building2 className="w-7 h-7 text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="font-semibold text-slate-900 text-base">
              No hospitals or clinics found within {directoryData.radiusKm} km of{' '}
              {directoryData.resolvedLocation.displayLabel}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              OpenStreetMap coverage varies by region. Try expanding the search radius or opening
              an external map search. MediSense AI never fabricates substitute listings.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {radiusKm < 50 && (
                <Button variant="primary" size="sm" onClick={() => handleRadiusChange(50)}>
                  Expand Radius to 50 km
                </Button>
              )}
              <a
                href={`https://www.google.com/maps/search/hospitals+near+${encodeURIComponent(
                  directoryData.resolvedLocation.displayLabel
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
              >
                Search on Google Maps
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

      {/* SECTION 4: Categorized Nearby Facilities (Hospitals first, then Clinics & Other) */}
      {!loading && directoryData && directoryData.hospitals.length > 0 && (
        <section className="space-y-6" aria-label="Nearby healthcare facility listings">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Found <strong>{hospitalsOnly.length}</strong> hospital(s) and{' '}
              <strong>{clinicsAndOther.length}</strong> clinic/other listing(s) within{' '}
              <strong>{directoryData.radiusKm} km</strong> of{' '}
              <strong>{directoryData.resolvedLocation.displayLabel}</strong> (approximate
              straight-line distances).
            </span>
            <span>Source: {directoryData.sourceAttribution}</span>
          </div>

          {hospitalsOnly.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                Hospitals ({hospitalsOnly.length})
              </h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {hospitalsOnly.map((facility) => (
                  <FacilityCard
                    key={facility.id}
                    facility={facility}
                    isSelected={selectedFacilityId === facility.id}
                    onSelect={() => setSelectedFacilityId(facility.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {clinicsAndOther.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                Clinics &amp; Other Healthcare Facilities ({clinicsAndOther.length})
              </h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {clinicsAndOther.map((facility) => (
                  <FacilityCard
                    key={facility.id}
                    facility={facility}
                    isSelected={selectedFacilityId === facility.id}
                    onSelect={() => setSelectedFacilityId(facility.id)}
                  />
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-500">
            Directory data is retrieved from third-party mapping providers ({directoryData.sourceAttribution}, retrieved{' '}
            {new Date(directoryData.retrievedAt).toLocaleString()}) and can be incomplete or
            outdated. A map listing does not prove that a facility is operational, licensed,
            equipped, or capable of providing emergency care.
          </p>
        </section>
      )}

      {/* Care Level Reference Guide */}
      <section className="space-y-4 pt-2">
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
