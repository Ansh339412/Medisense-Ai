import type {
  FacilityCategory,
  HospitalRecord,
  HospitalSearchResponse,
  LocationCandidate,
  ResolvedLocationInfo,
} from '../../src/types/assessment.js';
import { createSharedStore, type SharedStore } from './sharedStore.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
const USER_AGENT =
  'MediSense-AI-HealthcareNavigation/2.2 (https://github.com/Ansh339412/Medisense-Ai)';

const REVERSE_CACHE_TTL_SEC = 15 * 60;
const SEARCH_CACHE_TTL_SEC = 2 * 60;
const ISO2_COUNTRIES = new Set(['IN', 'US', 'GB', 'CA', 'AU', 'SG']);

let defaultStore: SharedStore = createSharedStore();
const inFlightSearches = new Map<string, Promise<HospitalSearchResponse>>();

class ProviderCircuitBreaker {
  private consecutiveFailures = 0;
  private openUntilMs = 0;
  private readonly threshold: number;
  private readonly cooldownMs: number;

  constructor(threshold = 3, cooldownMs = 60_000) {
    this.threshold = threshold;
    this.cooldownMs = cooldownMs;
  }

  isOpen(): boolean {
    return Date.now() < this.openUntilMs;
  }

  recordSuccess(): void {
    this.consecutiveFailures = 0;
    this.openUntilMs = 0;
  }

  recordFailure(): void {
    this.consecutiveFailures += 1;
    if (this.consecutiveFailures >= this.threshold) {
      this.openUntilMs = Date.now() + this.cooldownMs;
    }
  }

  reset(): void {
    this.consecutiveFailures = 0;
    this.openUntilMs = 0;
  }
}

const overpassBreaker = new ProviderCircuitBreaker(3, 60_000);
const nominatimBreaker = new ProviderCircuitBreaker(3, 60_000);

export function clearHospitalServiceCaches(): void {
  defaultStore.clear();
  inFlightSearches.clear();
  overpassBreaker.reset();
  nominatimBreaker.reset();
}

export function setHospitalSharedStore(store: SharedStore): void {
  defaultStore = store;
}

export function roundCoordinateForPrivacy(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function buildDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function classifyHealthcareFacility(
  name: string,
  tags: Record<string, string> = {}
): {
  facilityCategory: FacilityCategory;
  facilityGroup: 'hospital' | 'clinic_or_other';
  categoryLabel: string;
} {
  const lowerName = name.toLowerCase();
  const amenity = (tags.amenity ?? '').toLowerCase();
  const healthcare = (tags.healthcare ?? '').toLowerCase();
  const operatorType = (tags['operator:type'] ?? '').toLowerCase();
  const emergencyTag = (tags.emergency ?? '').toLowerCase();

  if (
    amenity === 'clinic' ||
    amenity === 'doctors' ||
    healthcare === 'clinic' ||
    healthcare === 'doctor'
  ) {
    if (lowerName.includes('community health') || /\bchc\b/.test(lowerName)) {
      return {
        facilityCategory: 'community_health_centre',
        facilityGroup: 'hospital',
        categoryLabel: 'Community Health Centre',
      };
    }
    if (lowerName.includes('primary health') || /\bphc\b/.test(lowerName)) {
      return {
        facilityCategory: 'primary_health_centre',
        facilityGroup: 'clinic_or_other',
        categoryLabel: 'Primary Health Centre',
      };
    }
    return {
      facilityCategory: 'clinic',
      facilityGroup: 'clinic_or_other',
      categoryLabel: 'Clinic',
    };
  }

  if (lowerName.includes('community health') || /\bchc\b/.test(lowerName)) {
    return {
      facilityCategory: 'community_health_centre',
      facilityGroup: 'hospital',
      categoryLabel: 'Community Health Centre',
    };
  }

  if (lowerName.includes('primary health') || /\bphc\b/.test(lowerName)) {
    return {
      facilityCategory: 'primary_health_centre',
      facilityGroup: 'clinic_or_other',
      categoryLabel: 'Primary Health Centre',
    };
  }

  if (
    emergencyTag === 'yes' &&
    (lowerName.includes('emergency') || lowerName.includes('trauma') || lowerName.includes('casualty'))
  ) {
    return {
      facilityCategory: 'emergency_department',
      facilityGroup: 'hospital',
      categoryLabel: 'Emergency Department',
    };
  }

  const isHospitalTag =
    amenity === 'hospital' ||
    healthcare === 'hospital' ||
    lowerName.includes('hospital') ||
    lowerName.includes('medical college') ||
    lowerName.includes('infirmary');

  if (isHospitalTag) {
    if (
      operatorType === 'government' ||
      operatorType === 'public' ||
      lowerName.includes('government') ||
      lowerName.includes('civil hospital') ||
      lowerName.includes('district hospital') ||
      lowerName.includes('nhs') ||
      lowerName.includes('aiims')
    ) {
      return {
        facilityCategory: 'government_hospital',
        facilityGroup: 'hospital',
        categoryLabel: 'Government Hospital',
      };
    }
    if (lowerName.includes('multispecial') || lowerName.includes('multi-special')) {
      return {
        facilityCategory: 'multispeciality_hospital',
        facilityGroup: 'hospital',
        categoryLabel: 'Multispeciality Hospital',
      };
    }
    if (lowerName.includes('general hospital')) {
      return {
        facilityCategory: 'general_hospital',
        facilityGroup: 'hospital',
        categoryLabel: 'General Hospital',
      };
    }
    return {
      facilityCategory: 'hospital',
      facilityGroup: 'hospital',
      categoryLabel: 'Hospital',
    };
  }

  if (lowerName.includes('clinic') || lowerName.includes('polyclinic') || lowerName.includes('dispensary')) {
    return {
      facilityCategory: 'clinic',
      facilityGroup: 'clinic_or_other',
      categoryLabel: 'Clinic',
    };
  }

  return {
    facilityCategory: 'other_healthcare',
    facilityGroup: 'clinic_or_other',
    categoryLabel: 'Healthcare Facility',
  };
}

interface OsmElement {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  timestamp?: string;
  tags?: Record<string, string>;
}

export function parseOverpassElements(
  elements: OsmElement[],
  centerLat: number,
  centerLng: number,
  radiusKm: number
): HospitalRecord[] {
  const records: HospitalRecord[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    if (!name) continue;

    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;

    const distanceKm = haversineDistanceKm(centerLat, centerLng, lat, lng);
    if (distanceKm > radiusKm) continue;

    const classification = classifyHealthcareFacility(name, tags);

    const addressParts = [
      tags['addr:housenumber'],
      tags['addr:street'],
      tags['addr:suburb'],
      tags['addr:city'] ?? tags['addr:town'] ?? tags['addr:village'],
      tags['addr:district'],
      tags['addr:state'],
      tags['addr:postcode'],
    ].filter((p): p is string => Boolean(p && p.trim()));

    const address =
      tags['addr:full']?.trim() ||
      (addressParts.length > 0
        ? addressParts.join(', ')
        : 'Address not listed in OpenStreetMap — confirm via directions');

    const rawSpecialties = tags['healthcare:speciality'] ?? tags.speciality ?? '';
    const specialties = rawSpecialties
      .split(/[;,]/)
      .map((s) => s.trim().replace(/_/g, ' '))
      .filter(Boolean);

    const emergencyTag = tags.emergency?.toLowerCase().trim();
    const emergencyServiceStatus: HospitalRecord['emergencyServiceStatus'] =
      emergencyTag === 'yes'
        ? 'reported_yes'
        : emergencyTag === 'no'
          ? 'reported_no'
          : 'unverified';

    const contactPhone = (tags.phone ?? tags['contact:phone'] ?? '').trim() || null;
    const rawWebsite = (tags.website ?? tags['contact:website'] ?? '').trim();
    const website =
      rawWebsite.startsWith('https://') || rawWebsite.startsWith('http://') ? rawWebsite : null;

    records.push({
      id: `osm-${el.type}-${el.id}`,
      name: name.slice(0, 140),
      ...classification,
      address: address.slice(0, 240),
      coordinates: { lat, lng },
      distanceKm,
      directionsUrl: buildDirectionsUrl(lat, lng),
      contactPhone,
      website,
      specialties: specialties.slice(0, 6),
      emergencyServiceStatus,
      listingSource: 'openstreetmap',
      sourceAttribution: 'OpenStreetMap contributors (Overpass API)',
      lastUpdated: el.timestamp ?? null,
    });
  }

  return records;
}

export function deduplicateAndSortFacilities(items: HospitalRecord[]): HospitalRecord[] {
  const unique: HospitalRecord[] = [];

  for (const candidate of items) {
    const normName = candidate.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const duplicate = unique.find((existing) => {
      const existingNorm = existing.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const distBetween = haversineDistanceKm(
        existing.coordinates.lat,
        existing.coordinates.lng,
        candidate.coordinates.lat,
        candidate.coordinates.lng
      );
      return existingNorm === normName && distBetween <= 0.4;
    });

    if (!duplicate) {
      unique.push(candidate);
    } else if (!duplicate.contactPhone && candidate.contactPhone) {
      duplicate.contactPhone = candidate.contactPhone;
    }
  }

  return unique.sort((a, b) => {
    if (a.facilityGroup !== b.facilityGroup) {
      return a.facilityGroup === 'hospital' ? -1 : 1;
    }
    return a.distanceKm - b.distanceKm;
  });
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number,
  fetchImpl: typeof fetch = fetch,
  store: SharedStore = defaultStore
): Promise<ResolvedLocationInfo> {
  const rLat = roundCoordinateForPrivacy(lat);
  const rLng = roundCoordinateForPrivacy(lng);
  const cacheKey = `medisense:rev:${rLat},${rLng}`;

  const cached = await store.get<ResolvedLocationInfo>(cacheKey);
  if (cached) return cached;

  if (nominatimBreaker.isOpen()) {
    return { displayLabel: 'Approximate detected location', approximate: true };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetchImpl(
      `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${encodeURIComponent(
        String(rLat)
      )}&lon=${encodeURIComponent(String(rLng))}&zoom=14&addressdetails=1`,
      {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: controller.signal,
      }
    );

    if (!res.ok) throw new Error(`Reverse geocode status ${res.status}`);

    const data = (await res.json()) as {
      address?: Record<string, string>;
      display_name?: string;
    };
    const addr = data.address ?? {};

    const locality =
      addr.neighbourhood ?? addr.suburb ?? addr.quarter ?? addr.hamlet ?? addr.residential;
    const city = addr.city ?? addr.town ?? addr.village ?? addr.municipality;
    const district = addr.state_district ?? addr.county;
    const state = addr.state ?? addr.region;
    const country = addr.country;

    const parts = Array.from(
      new Set([locality, city, state, country].filter((p): p is string => Boolean(p && p.trim())))
    );

    const resolved: ResolvedLocationInfo = {
      displayLabel:
        parts.length > 0
          ? parts.slice(0, 3).join(', ')
          : data.display_name?.split(',').slice(0, 3).join(',').trim() ||
            'Approximate detected location',
      locality,
      city,
      district,
      state,
      country,
      approximate: parts.length === 0,
    };

    nominatimBreaker.recordSuccess();
    await store.set(cacheKey, resolved, REVERSE_CACHE_TTL_SEC);
    return resolved;
  } catch {
    nominatimBreaker.recordFailure();
    return { displayLabel: 'Approximate detected location', approximate: true };
  } finally {
    clearTimeout(timeout);
  }
}

async function geocodeLocationCandidates(
  query: string,
  countryCode: string | undefined,
  fetchImpl: typeof fetch
): Promise<Array<{ lat: number; lng: number; resolvedLocation: ResolvedLocationInfo }>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const iso = countryCode?.toUpperCase();
    const countryParam = iso && ISO2_COUNTRIES.has(iso) ? `&countrycodes=${iso.toLowerCase()}` : '';
    const res = await fetchImpl(
      `${NOMINATIM_SEARCH_URL}?format=jsonv2&limit=5&addressdetails=1${countryParam}&q=${encodeURIComponent(
        query.trim()
      )}`,
      {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: controller.signal,
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
      address?: Record<string, string>;
    }>;

    const candidates: Array<{ lat: number; lng: number; resolvedLocation: ResolvedLocationInfo }> = [];
    for (const item of data) {
      if (!item.lat || !item.lon) continue;
      const lat = Number.parseFloat(item.lat);
      const lng = Number.parseFloat(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const alreadyNear = candidates.some((c) => haversineDistanceKm(c.lat, c.lng, lat, lng) < 8);
      if (alreadyNear) continue;

      const addr = item.address ?? {};
      const locality = addr.neighbourhood ?? addr.suburb;
      const city = addr.city ?? addr.town ?? addr.village ?? addr.municipality;
      const district = addr.state_district ?? addr.county;
      const state = addr.state ?? addr.region;
      const country = addr.country;

      const parts = Array.from(
        new Set([locality, city, state, country].filter((p): p is string => Boolean(p && p.trim())))
      );

      candidates.push({
        lat: roundCoordinateForPrivacy(lat),
        lng: roundCoordinateForPrivacy(lng),
        resolvedLocation: {
          displayLabel:
            parts.length > 0
              ? parts.slice(0, 3).join(', ')
              : item.display_name?.split(',').slice(0, 3).join(',').trim() || query.trim(),
          locality,
          city,
          district,
          state,
          country,
        },
      });
    }
    return candidates;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchNearbyHospitals(
  params: { location?: string; lat?: number; lng?: number; radiusKm: number; countryCode?: string },
  fetchImpl: typeof fetch = fetch,
  store: SharedStore = defaultStore
): Promise<HospitalSearchResponse> {
  const retrievedAt = new Date().toISOString();

  let centerLat: number;
  let centerLng: number;
  let resolvedLocation: ResolvedLocationInfo;

  if (typeof params.lat === 'number' && typeof params.lng === 'number') {
    centerLat = roundCoordinateForPrivacy(params.lat);
    centerLng = roundCoordinateForPrivacy(params.lng);
    resolvedLocation = await reverseGeocodeCoordinates(centerLat, centerLng, fetchImpl, store);
  } else if (params.location && params.location.trim().length >= 2) {
    const candidates = await geocodeLocationCandidates(params.location, params.countryCode, fetchImpl);
    if (candidates.length === 0) {
      return {
        locationLabel: params.location.trim(),
        resolvedLocation: { displayLabel: params.location.trim(), approximate: true },
        center: null,
        radiusKm: params.radiusKm,
        provider: 'openstreetmap',
        sourceAttribution: 'OpenStreetMap (Nominatim)',
        retrievedAt,
        hospitals: [],
        invalidLocation: true,
        message: `Could not locate "${params.location.trim()}". Check the spelling or include a city, state, or postal code.`,
      };
    }

    if (candidates.length > 1) {
      const ambiguousLocations: LocationCandidate[] = candidates.map((c) => ({
        displayLabel: c.resolvedLocation.displayLabel,
        lat: c.lat,
        lng: c.lng,
        country: c.resolvedLocation.country,
      }));
      return {
        locationLabel: params.location.trim(),
        resolvedLocation: { displayLabel: params.location.trim(), approximate: true },
        center: null,
        radiusKm: params.radiusKm,
        provider: 'openstreetmap',
        sourceAttribution: 'OpenStreetMap (Nominatim)',
        retrievedAt,
        hospitals: [],
        ambiguousLocations,
        message: `Multiple locations matched "${params.location.trim()}". Confirm the exact locality below before searching.`,
      };
    }

    const first = candidates[0]!;
    centerLat = first.lat;
    centerLng = first.lng;
    resolvedLocation = first.resolvedLocation;
  } else {
    return {
      locationLabel: '',
      resolvedLocation: { displayLabel: 'No location provided', approximate: true },
      center: null,
      radiusKm: params.radiusKm,
      provider: 'openstreetmap',
      sourceAttribution: 'OpenStreetMap',
      retrievedAt,
      hospitals: [],
      invalidLocation: true,
      message: 'Provide either a valid latitude/longitude pair or a location search query.',
    };
  }

  const searchCacheKey = `medisense:hosp:${centerLat},${centerLng},${params.radiusKm}`;
  const cachedResult = await store.get<HospitalSearchResponse>(searchCacheKey);
  if (cachedResult) {
    return {
      ...cachedResult,
      locationLabel: resolvedLocation.displayLabel,
      resolvedLocation,
    };
  }

  const existingInFlight = inFlightSearches.get(searchCacheKey);
  if (existingInFlight) {
    const shared = await existingInFlight;
    return {
      ...shared,
      locationLabel: resolvedLocation.displayLabel,
      resolvedLocation,
    };
  }

  const runUpstream = async (): Promise<HospitalSearchResponse> => {
    const radiusMeters = Math.round(params.radiusKm * 1000);
    const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

    if (googleKey) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        const response = await fetchImpl('https://places.googleapis.com/v1/places:searchNearby', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': googleKey,
            'X-Goog-FieldMask':
              'places.id,places.displayName,places.formattedAddress,places.location,places.nationalPhoneNumber,places.websiteUri,places.types',
          },
          body: JSON.stringify({
            includedTypes: ['hospital', 'medical_clinic'],
            maxResultCount: 20,
            locationRestriction: {
              circle: {
                center: { latitude: centerLat, longitude: centerLng },
                radius: Math.min(radiusMeters, 50000),
              },
            },
          }),
          signal: controller.signal,
        });

        if (response.ok) {
          const json = (await response.json()) as {
            places?: Array<{
              id?: string;
              displayName?: { text?: string };
              formattedAddress?: string;
              location?: { latitude?: number; longitude?: number };
              nationalPhoneNumber?: string;
              websiteUri?: string;
              types?: string[];
            }>;
          };

          const rawPlaces: HospitalRecord[] = (json.places ?? [])
            .filter((p) => p.displayName?.text && p.location?.latitude && p.location?.longitude)
            .map((p) => {
              const lat = p.location!.latitude!;
              const lng = p.location!.longitude!;
              const distanceKm = haversineDistanceKm(centerLat, centerLng, lat, lng);
              const isHospitalType = (p.types ?? []).includes('hospital');
              const classification = classifyHealthcareFacility(p.displayName!.text!, {
                amenity: isHospitalType ? 'hospital' : 'clinic',
              });

              return {
                id: `gplaces-${p.id ?? `${lat}-${lng}`}`,
                name: p.displayName!.text!,
                ...classification,
                address: p.formattedAddress ?? 'Address not listed',
                coordinates: { lat, lng },
                distanceKm,
                directionsUrl: buildDirectionsUrl(lat, lng),
                contactPhone: p.nationalPhoneNumber ?? null,
                website: p.websiteUri ?? null,
                specialties: [],
                emergencyServiceStatus: 'unverified' as const,
                listingSource: 'google_places' as const,
                sourceAttribution: 'Google Places listing',
                lastUpdated: null,
              };
            })
            .filter((h) => h.distanceKm <= params.radiusKm);

          const result: HospitalSearchResponse = {
            locationLabel: resolvedLocation.displayLabel,
            resolvedLocation,
            center: { lat: centerLat, lng: centerLng },
            radiusKm: params.radiusKm,
            provider: 'google_places',
            sourceAttribution: 'Google Maps Platform (Places API)',
            retrievedAt,
            hospitals: deduplicateAndSortFacilities(rawPlaces).slice(0, 25),
          };
          await store.set(searchCacheKey, result, SEARCH_CACHE_TTL_SEC);
          return result;
        }
      } catch {
        // Fall through cleanly to OpenStreetMap
      } finally {
        clearTimeout(timeout);
      }
    }

    const overpassQuery = `[out:json][timeout:4];(node["amenity"~"^(hospital|clinic)$"](around:${radiusMeters},${centerLat},${centerLng});way["amenity"~"^(hospital|clinic)$"](around:${radiusMeters},${centerLat},${centerLng});node["healthcare"~"^(hospital|clinic|centre)$"](around:${radiusMeters},${centerLat},${centerLng});way["healthcare"~"^(hospital|clinic|centre)$"](around:${radiusMeters},${centerLat},${centerLng}););out center meta;`;

    const fetchOverpass = async (): Promise<HospitalRecord[]> => {
      if (overpassBreaker.isOpen()) throw new Error('Overpass circuit open');
      for (const endpoint of OVERPASS_ENDPOINTS) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);
        try {
          const res = await fetchImpl(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'User-Agent': USER_AGENT,
            },
            body: `data=${encodeURIComponent(overpassQuery)}`,
            signal: controller.signal,
          });
          if (!res.ok) continue;
          const json = (await res.json()) as { elements?: OsmElement[] };
          overpassBreaker.recordSuccess();
          return parseOverpassElements(json.elements ?? [], centerLat, centerLng, params.radiusKm);
        } catch {
          // Try next mirror
        } finally {
          clearTimeout(timeout);
        }
      }
      overpassBreaker.recordFailure();
      throw new Error('Overpass unavailable');
    };

    const fetchNominatim = async (): Promise<HospitalRecord[]> => {
      if (nominatimBreaker.isOpen()) throw new Error('Nominatim circuit open');
      const latDelta = params.radiusKm / 111;
      const cosLat = Math.max(0.1, Math.cos((centerLat * Math.PI) / 180));
      const lngDelta = params.radiusKm / (111 * cosLat);
      const viewbox = [
        (centerLng - lngDelta).toFixed(4),
        (centerLat + latDelta).toFixed(4),
        (centerLng + lngDelta).toFixed(4),
        (centerLat - latDelta).toFixed(4),
      ].join(',');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const nomRes = await fetchImpl(
          `${NOMINATIM_SEARCH_URL}?format=jsonv2&q=hospital&viewbox=${encodeURIComponent(
            viewbox
          )}&bounded=1&addressdetails=1&extratags=1&limit=20`,
          {
            headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
            signal: controller.signal,
          }
        );
        if (!nomRes.ok) {
          nominatimBreaker.recordFailure();
          throw new Error(`Nominatim ${nomRes.status}`);
        }
        const items = (await nomRes.json()) as Array<{
          place_id?: number;
          osm_id?: number;
          name?: string;
          type?: string;
          display_name?: string;
          lat?: string;
          lon?: string;
          extratags?: Record<string, string>;
        }>;

        nominatimBreaker.recordSuccess();
        const records: HospitalRecord[] = [];
        for (const item of items) {
          if (!item.lat || !item.lon) continue;
          const facilityName = (item.name || item.display_name?.split(',')[0] || '').trim();
          if (!facilityName) continue;

          const lat = Number.parseFloat(item.lat);
          const lng = Number.parseFloat(item.lon);
          const distanceKm = haversineDistanceKm(centerLat, centerLng, lat, lng);
          if (distanceKm > params.radiusKm) continue;

          const extra = item.extratags ?? {};
          const classification = classifyHealthcareFacility(facilityName, {
            ...extra,
            amenity: item.type ?? extra.amenity ?? '',
          });

          const emergencyTag = extra.emergency?.toLowerCase().trim();
          const emergencyServiceStatus: HospitalRecord['emergencyServiceStatus'] =
            emergencyTag === 'yes'
              ? 'reported_yes'
              : emergencyTag === 'no'
                ? 'reported_no'
                : 'unverified';
          const contactPhone = (extra.phone ?? extra['contact:phone'] ?? '').trim() || null;
          const rawWebsite = (extra.website ?? extra['contact:website'] ?? '').trim();
          const website =
            rawWebsite.startsWith('https://') || rawWebsite.startsWith('http://')
              ? rawWebsite
              : null;

          records.push({
            id: `osm-nom-${item.place_id ?? item.osm_id ?? `${lat}-${lng}`}`,
            name: facilityName.slice(0, 140),
            ...classification,
            address: (item.display_name ?? 'Address not listed — confirm via directions').slice(
              0,
              240
            ),
            coordinates: { lat, lng },
            distanceKm,
            directionsUrl: buildDirectionsUrl(lat, lng),
            contactPhone,
            website,
            specialties: (extra['healthcare:speciality'] ?? '')
              .split(/[;,]/)
              .map((s) => s.trim().replace(/_/g, ' '))
              .filter(Boolean)
              .slice(0, 5),
            emergencyServiceStatus,
            listingSource: 'openstreetmap',
            sourceAttribution: 'OpenStreetMap contributors (Nominatim)',
            lastUpdated: null,
          });
        }
        return records;
      } catch (err) {
        nominatimBreaker.recordFailure();
        throw err;
      } finally {
        clearTimeout(timeout);
      }
    };

    const [overpassSettled, nominatimSettled] = await Promise.allSettled([
      fetchOverpass(),
      fetchNominatim(),
    ]);

    const overpassOk = overpassSettled.status === 'fulfilled';
    const nominatimOk = nominatimSettled.status === 'fulfilled';

    if (overpassOk || nominatimOk) {
      const merged = deduplicateAndSortFacilities([
        ...(overpassOk ? overpassSettled.value : []),
        ...(nominatimOk ? nominatimSettled.value : []),
      ]).slice(0, 25);

      const result: HospitalSearchResponse = {
        locationLabel: resolvedLocation.displayLabel,
        resolvedLocation,
        center: { lat: centerLat, lng: centerLng },
        radiusKm: params.radiusKm,
        provider: 'openstreetmap',
        sourceAttribution: overpassOk
          ? 'OpenStreetMap contributors (Overpass API & Nominatim)'
          : 'OpenStreetMap contributors (Nominatim)',
        retrievedAt,
        hospitals: merged,
      };

      await store.set(searchCacheKey, result, SEARCH_CACHE_TTL_SEC);
      return result;
    }

    return {
      locationLabel: resolvedLocation.displayLabel,
      resolvedLocation,
      center: { lat: centerLat, lng: centerLng },
      radiusKm: params.radiusKm,
      provider: 'openstreetmap',
      sourceAttribution: 'OpenStreetMap contributors',
      retrievedAt,
      hospitals: [],
      fallback: true,
      message:
        'Nearby healthcare directory services are temporarily unreachable. MediSense AI never fabricates hospital listings. For life-threatening emergencies, call your local emergency number immediately.',
    };
  };

  const promise = runUpstream();
  inFlightSearches.set(searchCacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightSearches.delete(searchCacheKey);
  }
}
