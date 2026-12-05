import type { HospitalRecord, HospitalSearchResponse } from '../../src/types/assessment.js';

export interface PresetLocation {
  key: string;
  label: string;
  lat: number;
  lng: number;
}

export const INITIAL_PRESET_LOCATIONS: PresetLocation[] = [
  { key: 'talwara', label: 'Talwara, Punjab, India', lat: 31.95, lng: 75.8667 },
  { key: 'mukerian', label: 'Mukerian, Punjab, India', lat: 31.9547, lng: 75.6164 },
  { key: 'hoshiarpur', label: 'Hoshiarpur, Punjab, India', lat: 31.5322, lng: 75.9172 },
];

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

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
  retrievedAt: string
): HospitalRecord[] {
  const seen = new Set<string>();
  const records: HospitalRecord[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    if (!name) continue; // Never invent facility names

    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;

    const dedupeKey = `${name.toLowerCase()}-${lat.toFixed(3)}-${lng.toFixed(3)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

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
        : 'Street address not listed in OpenStreetMap — verify via map directions');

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
      address: address.slice(0, 240),
      coordinates: { lat, lng },
      distanceKm: haversineDistanceKm(centerLat, centerLng, lat, lng),
      directionsUrl: buildDirectionsUrl(lat, lng),
      contactPhone,
      website,
      specialties: specialties.slice(0, 6),
      emergencyServiceStatus,
      verificationStatus: 'openstreetmap_verified',
      sourceAttribution: 'OpenStreetMap contributors (Overpass API)',
      lastUpdated: el.timestamp ?? retrievedAt,
    });
  }

  return records.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20);
}

async function resolveLocation(
  params: { location?: string; lat?: number; lng?: number },
  fetchImpl: typeof fetch
): Promise<{ label: string; lat: number; lng: number } | null> {
  if (typeof params.lat === 'number' && typeof params.lng === 'number') {
    return {
      label: `Coordinates (${params.lat.toFixed(4)}, ${params.lng.toFixed(4)})`,
      lat: params.lat,
      lng: params.lng,
    };
  }

  const query = (params.location ?? 'Talwara').trim();
  const preset = INITIAL_PRESET_LOCATIONS.find(
    (p) => p.key === query.toLowerCase() || p.label.toLowerCase().startsWith(query.toLowerCase())
  );
  if (preset) {
    return { label: preset.label, lat: preset.lat, lng: preset.lng };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetchImpl(
      `${NOMINATIM_URL}?format=json&limit=1&q=${encodeURIComponent(query)}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'MediSense-AI-HospitalDirectory/2.0',
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
    const first = data[0];
    if (!first?.lat || !first?.lon) return null;
    return {
      label: first.display_name ?? query,
      lat: Number.parseFloat(first.lat),
      lng: Number.parseFloat(first.lon),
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
  const resolved = await resolveLocation(params, fetchImpl);

  if (!resolved) {
    return {
      locationLabel: params.location ?? 'Unknown location',
      center: { lat: 31.95, lng: 75.8667 },
      radiusKm: params.radiusKm,
      provider: 'openstreetmap_overpass',
      sourceAttribution: 'OpenStreetMap (Nominatim & Overpass API)',
      retrievedAt,
      hospitals: [],
      fallback: true,
      message:
        'Could not resolve that location right now. Try selecting Talwara, Mukerian, or Hoshiarpur, or verify nearby hospitals directly on Google Maps / OpenStreetMap.',
    };
  }

  const radiusMeters = Math.round(params.radiusKm * 1000);
  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  // Optional Google Places API (New) when server-side GOOGLE_MAPS_API_KEY is configured
  if (googleKey) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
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
          includedTypes: ['hospital'],
          maxResultCount: 15,
          locationRestriction: {
            circle: {
              center: { latitude: resolved.lat, longitude: resolved.lng },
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

        const hospitals: HospitalRecord[] = (json.places ?? [])
          .filter((p) => p.displayName?.text && p.location?.latitude && p.location?.longitude)
          .map((p) => {
            const lat = p.location!.latitude!;
            const lng = p.location!.longitude!;
            return {
              id: `gplaces-${p.id ?? `${lat}-${lng}`}`,
              name: p.displayName!.text!,
              address: p.formattedAddress ?? 'Address not listed',
              coordinates: { lat, lng },
              distanceKm: haversineDistanceKm(resolved.lat, resolved.lng, lat, lng),
              directionsUrl: buildDirectionsUrl(lat, lng),
              contactPhone: p.nationalPhoneNumber ?? null,
              website: p.websiteUri ?? null,
              specialties: (p.types ?? [])
                .filter((t) => t !== 'point_of_interest' && t !== 'establishment')
                .map((t) => t.replace(/_/g, ' '))
                .slice(0, 4),
              // Never claim 24-hour emergency service without explicit verification
              emergencyServiceStatus: 'unverified' as const,
              verificationStatus: 'google_places_verified' as const,
              sourceAttribution: 'Google Maps Platform (Places API)',
              lastUpdated: retrievedAt,
            };
          })
          .sort((a, b) => a.distanceKm - b.distanceKm);

        return {
          locationLabel: resolved.label,
          center: { lat: resolved.lat, lng: resolved.lng },
          radiusKm: params.radiusKm,
          provider: 'google_places',
          sourceAttribution: 'Google Maps Platform (Places API)',
          retrievedAt,
          hospitals,
        };
      }
    } catch {
      // Fall through cleanly to OpenStreetMap Overpass API
    } finally {
      clearTimeout(timeout);
    }
  }

  // Run OpenStreetMap Overpass (4s fast cap) and Nominatim bounded search (5s cap) IN PARALLEL
  // so cloud deployments respond in ~1-3 seconds instead of timing out sequentially.
  const overpassQuery = `[out:json][timeout:4];(node["amenity"="hospital"](around:${radiusMeters},${resolved.lat},${resolved.lng});way["amenity"="hospital"](around:${radiusMeters},${resolved.lat},${resolved.lng});node["amenity"="clinic"](around:${radiusMeters},${resolved.lat},${resolved.lng}););out center meta;`;

  const fetchOverpass = async (): Promise<HospitalRecord[]> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetchImpl(OVERPASS_ENDPOINTS[0]!, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'MediSense-AI-HospitalDirectory/2.0',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const json = (await res.json()) as { elements?: OsmElement[] };
      return parseOverpassElements(json.elements ?? [], resolved.lat, resolved.lng, retrievedAt);
    } finally {
      clearTimeout(timeout);
    }
  };

  const fetchNominatim = async (): Promise<HospitalRecord[]> => {
    const latDelta = params.radiusKm / 111;
    const lngDelta = params.radiusKm / (111 * Math.cos((resolved.lat * Math.PI) / 180));
    const viewbox = [
      (resolved.lng - lngDelta).toFixed(4),
      (resolved.lat + latDelta).toFixed(4),
      (resolved.lng + lngDelta).toFixed(4),
      (resolved.lat - latDelta).toFixed(4),
    ].join(',');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const nomRes = await fetchImpl(
        `${NOMINATIM_URL}?format=jsonv2&q=hospital&viewbox=${encodeURIComponent(
          viewbox
        )}&bounded=1&addressdetails=1&extratags=1&limit=15`,
        {
          headers: {
            Accept: 'application/json',
            'User-Agent':
              'MediSense-AI-HospitalDirectory/2.0 (https://github.com/Ansh339412/Medisense-Ai)',
          },
          signal: controller.signal,
        }
      );
      if (!nomRes.ok) throw new Error(`Nominatim ${nomRes.status}`);
      const items = (await nomRes.json()) as Array<{
        place_id?: number;
        osm_id?: number;
        name?: string;
        display_name?: string;
        lat?: string;
        lon?: string;
        extratags?: Record<string, string>;
      }>;

      return items
        .filter((item) => item.lat && item.lon && (item.name || item.display_name))
        .map((item) => {
          const lat = Number.parseFloat(item.lat!);
          const lng = Number.parseFloat(item.lon!);
          const extra = item.extratags ?? {};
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

          return {
            id: `osm-nom-${item.place_id ?? item.osm_id ?? `${lat}-${lng}`}`,
            name: (item.name || item.display_name!.split(',')[0] || 'Hospital').slice(0, 140),
            address: (item.display_name ?? 'Verify address via map directions').slice(0, 240),
            coordinates: { lat, lng },
            distanceKm: haversineDistanceKm(resolved.lat, resolved.lng, lat, lng),
            directionsUrl: buildDirectionsUrl(lat, lng),
            contactPhone,
            website,
            specialties: (extra['healthcare:speciality'] ?? '')
              .split(/[;,]/)
              .map((s) => s.trim().replace(/_/g, ' '))
              .filter(Boolean)
              .slice(0, 5),
            emergencyServiceStatus,
            verificationStatus: 'openstreetmap_verified' as const,
            sourceAttribution: 'OpenStreetMap contributors (Nominatim)',
            lastUpdated: retrievedAt,
          };
        })
        .filter((h) => h.distanceKm <= params.radiusKm + 5);
    } finally {
      clearTimeout(timeout);
    }
  };

  const [overpassSettled, nominatimSettled] = await Promise.allSettled([
    fetchOverpass(),
    fetchNominatim(),
  ]);

  const combined: HospitalRecord[] = [];
  const seenKeys = new Set<string>();
  const addUnique = (items: HospitalRecord[]) => {
    for (const h of items) {
      const key = `${h.name.toLowerCase()}-${h.coordinates.lat.toFixed(2)}-${h.coordinates.lng.toFixed(2)}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        combined.push(h);
      }
    }
  };

  const overpassOk = overpassSettled.status === 'fulfilled';
  const nominatimOk = nominatimSettled.status === 'fulfilled';
  if (overpassOk) addUnique(overpassSettled.value);
  if (nominatimOk) addUnique(nominatimSettled.value);

  if (overpassOk || nominatimOk) {
    combined.sort((a, b) => a.distanceKm - b.distanceKm);
    return {
      locationLabel: resolved.label,
      center: { lat: resolved.lat, lng: resolved.lng },
      radiusKm: params.radiusKm,
      provider: 'openstreetmap_overpass',
      sourceAttribution: overpassOk
        ? 'OpenStreetMap contributors (Overpass API & Nominatim)'
        : 'OpenStreetMap contributors (Nominatim)',
      retrievedAt,
      hospitals: combined.slice(0, 20),
    };
  }

  return {
    locationLabel: resolved.label,
    center: { lat: resolved.lat, lng: resolved.lng },
    radiusKm: params.radiusKm,
    provider: 'openstreetmap_overpass',
    sourceAttribution: 'OpenStreetMap contributors',
    retrievedAt,
    hospitals: [],
    fallback: true,
    message:
      'Live hospital directory service is temporarily unreachable. MediSense AI never invents hospital names, addresses, or emergency availability. In an emergency in India, call 112 (ERSS) or 102 (National Ambulance Service).',
  };
}
