import type {
  FacilityCategory,
  HospitalRecord,
  HospitalSearchResponse,
  ResolvedLocationInfo,
} from '../../src/types/assessment.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';
const USER_AGENT =
  'MediSense-AI-HealthcareNavigation/2.1 (https://github.com/Ansh339412/Medisense-Ai)';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const reverseGeocodeCache = new Map<string, CacheEntry<ResolvedLocationInfo>>();
const searchCache = new Map<string, CacheEntry<HospitalSearchResponse>>();

const REVERSE_CACHE_TTL_MS = 15 * 60 * 1000;
const SEARCH_CACHE_TTL_MS = 2 * 60 * 1000;

export function clearHospitalServiceCaches(): void {
  reverseGeocodeCache.clear();
  searchCache.clear();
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

  // Distinguish clinics & doctor offices first — never misclassify a clinic as a hospital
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
    if (distanceKm > radiusKm) continue; // Strict geographic radius filtering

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

/**
 * Deduplicates facilities across providers using normalized name + coordinate proximity (~300m).
 * Prioritizes hospitals first, then clinics/other, sorted by approximate straight-line distance.
 */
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
  fetchImpl: typeof fetch = fetch
): Promise<ResolvedLocationInfo> {
  const rLat = roundCoordinateForPrivacy(lat);
  const rLng = roundCoordinateForPrivacy(lng);
  const cacheKey = `${rLat},${rLng}`;
  const now = Date.now();

  const cached = reverseGeocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetchImpl(
      `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${encodeURIComponent(
        String(rLat)
      )}&lon=${encodeURIComponent(String(rLng))}&zoom=14&addressdetails=1`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
        },
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      throw new Error(`Reverse geocode status ${res.status}`);
    }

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

    reverseGeocodeCache.set(cacheKey, {
      value: resolved,
      expiresAt: now + REVERSE_CACHE_TTL_MS,
    });

    return resolved;
  } catch {
    return {
      displayLabel: 'Approximate detected location',
      approximate: true,
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function geocodeLocationQuery(
  query: string,
  fetchImpl: typeof fetch
): Promise<{ lat: number; lng: number; resolvedLocation: ResolvedLocationInfo } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetchImpl(
      `${NOMINATIM_SEARCH_URL}?format=jsonv2&limit=1&addressdetails=1&q=${encodeURIComponent(
        query.trim()
      )}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': USER_AGENT,
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
      address?: Record<string, string>;
    }>;
    const first = data[0];
    if (!first?.lat || !first?.lon) return null;

    const lat = Number.parseFloat(first.lat);
    const lng = Number.parseFloat(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const addr = first.address ?? {};
    const locality = addr.neighbourhood ?? addr.suburb;
    const city = addr.city ?? addr.town ?? addr.village ?? addr.municipality;
    const district = addr.state_district ?? addr.county;
    const state = addr.state ?? addr.region;
    const country = addr.country;

    const parts = Array.from(
      new Set([locality, city, state, country].filter((p): p is string => Boolean(p && p.trim())))
    );

    return {
      lat,
      lng,
      resolvedLocation: {
        displayLabel:
          parts.length > 0
            ? parts.slice(0, 3).join(', ')
            : first.display_name?.split(',').slice(0, 3).join(',').trim() || query.trim(),
        locality,
        city,
        district,
        state,
        country,
      },
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchNearbyHospitals(
  params: { location?: string; lat?: number; lng?: number; radiusKm: number },
  fetchImpl: typeof fetch = fetch
): Promise<HospitalSearchResponse> {
  const retrievedAt = new Date().toISOString();

  let centerLat: number;
  let centerLng: number;
  let resolvedLocation: ResolvedLocationInfo;

  if (typeof params.lat === 'number' && typeof params.lng === 'number') {
    centerLat = roundCoordinateForPrivacy(params.lat);
    centerLng = roundCoordinateForPrivacy(params.lng);
    resolvedLocation = await reverseGeocodeCoordinates(centerLat, centerLng, fetchImpl);
  } else if (params.location && params.location.trim().length >= 2) {
    const geocoded = await geocodeLocationQuery(params.location, fetchImpl);
    if (!geocoded) {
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
        message: `Could not locate "${params.location.trim()}". Check the spelling or try a nearby city, locality, or postal code.`,
      };
    }
    centerLat = roundCoordinateForPrivacy(geocoded.lat);
    centerLng = roundCoordinateForPrivacy(geocoded.lng);
    resolvedLocation = geocoded.resolvedLocation;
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

  // Check short-TTL result cache to respect provider policies
  const searchCacheKey = `${centerLat},${centerLng},${params.radiusKm}`;
  const now = Date.now();
  const cachedResult = searchCache.get(searchCacheKey);
  if (cachedResult && cachedResult.expiresAt > now) {
    return {
      ...cachedResult.value,
      locationLabel: resolvedLocation.displayLabel,
      resolvedLocation,
    };
  }

  const radiusMeters = Math.round(params.radiusKm * 1000);
  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  // Optional Google Places API (New) when server-side GOOGLE_MAPS_API_KEY is configured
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
        searchCache.set(searchCacheKey, { value: result, expiresAt: now + SEARCH_CACHE_TTL_MS });
        return result;
      }
    } catch {
      // Fall through cleanly to OpenStreetMap
    } finally {
      clearTimeout(timeout);
    }
  }

  // Parallel OpenStreetMap Overpass (fast 4.5s cap) + Nominatim bounded POI search (5s cap)
  const overpassQuery = `[out:json][timeout:4];(node["amenity"~"^(hospital|clinic)$"](around:${radiusMeters},${centerLat},${centerLng});way["amenity"~"^(hospital|clinic)$"](around:${radiusMeters},${centerLat},${centerLng});node["healthcare"~"^(hospital|clinic|centre)$"](around:${radiusMeters},${centerLat},${centerLng});way["healthcare"~"^(hospital|clinic|centre)$"](around:${radiusMeters},${centerLat},${centerLng}););out center meta;`;

  const fetchOverpass = async (): Promise<HospitalRecord[]> => {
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
        return parseOverpassElements(json.elements ?? [], centerLat, centerLng, params.radiusKm);
      } catch {
        // Try next mirror
      } finally {
        clearTimeout(timeout);
      }
    }
    throw new Error('Overpass unavailable');
  };

  const fetchNominatim = async (): Promise<HospitalRecord[]> => {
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
          headers: {
            Accept: 'application/json',
            'User-Agent': USER_AGENT,
          },
          signal: controller.signal,
        }
      );
      if (!nomRes.ok) throw new Error(`Nominatim ${nomRes.status}`);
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

      const records: HospitalRecord[] = [];
      for (const item of items) {
        if (!item.lat || !item.lon) continue;
        const facilityName = (item.name || item.display_name?.split(',')[0] || '').trim();
        if (!facilityName) continue;

        const lat = Number.parseFloat(item.lat);
        const lng = Number.parseFloat(item.lon);
        const distanceKm = haversineDistanceKm(centerLat, centerLng, lat, lng);
        if (distanceKm > params.radiusKm) continue; // Strict radius enforcement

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
          rawWebsite.startsWith('https://') || rawWebsite.startsWith('http://') ? rawWebsite : null;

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

    searchCache.set(searchCacheKey, { value: result, expiresAt: now + SEARCH_CACHE_TTL_MS });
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
}
