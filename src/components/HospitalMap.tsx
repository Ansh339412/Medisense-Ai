import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type { HospitalRecord } from '../types/assessment';

interface HospitalMapProps {
  center: { lat: number; lng: number };
  locationLabel: string;
  radiusKm: number;
  facilities: HospitalRecord[];
  selectedFacilityId: string | null;
  onSelectFacility: (facilityId: string) => void;
}

export function HospitalMap({
  center,
  locationLabel,
  radiusKm,
  facilities,
  selectedFacilityId,
  onSelectFacility,
}: HospitalMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<string, L.CircleMarker>>(new Map());

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution:
          'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, TomTom, Garmin, FAO, NOAA, USGS',
        maxZoom: 19,
      }
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    const markersMap = markerByIdRef.current;
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markersMap.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update center, radius circle, and facility markers whenever inputs change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markerByIdRef.current.clear();

    // Search radius circle
    const radiusCircle = L.circle([center.lat, center.lng], {
      radius: radiusKm * 1000,
      color: '#0f766e',
      weight: 1.5,
      opacity: 0.45,
      fillColor: '#0f766e',
      fillOpacity: 0.05,
    }).addTo(group);

    // User / search center marker
    L.circleMarker([center.lat, center.lng], {
      radius: 8,
      color: '#ffffff',
      weight: 2.5,
      fillColor: '#0f766e',
      fillOpacity: 1,
    })
      .bindPopup(`<strong>Search center</strong><br/>${locationLabel}`)
      .addTo(group);

    const bounds = L.latLngBounds([[center.lat, center.lng]]);

    for (const facility of facilities) {
      const isHospital = facility.facilityGroup === 'hospital';
      const isSelected = facility.id === selectedFacilityId;

      const marker = L.circleMarker([facility.coordinates.lat, facility.coordinates.lng], {
        radius: isSelected ? 10 : isHospital ? 8 : 6.5,
        color: '#ffffff',
        weight: isSelected ? 3 : 2,
        fillColor: isHospital ? '#b91c1c' : '#0e7490',
        fillOpacity: 0.95,
      });

      const escapedName = facility.name.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const escapedCat = facility.categoryLabel.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      marker.bindPopup(
        `<div style="min-width:160px"><strong>${escapedName}</strong><br/><span style="color:#475569;font-size:12px">${escapedCat} • ~${facility.distanceKm} km</span></div>`
      );
      marker.on('click', () => {
        onSelectFacility(facility.id);
      });

      marker.addTo(group);
      markerByIdRef.current.set(facility.id, marker);
      bounds.extend([facility.coordinates.lat, facility.coordinates.lng]);
    }

    if (facilities.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    } else {
      map.fitBounds(radiusCircle.getBounds(), { padding: [20, 20], maxZoom: 13 });
    }
  }, [center.lat, center.lng, locationLabel, radiusKm, facilities, selectedFacilityId, onSelectFacility]);

  // Open popup & pan when a facility is selected from the list
  useEffect(() => {
    if (!selectedFacilityId || !mapRef.current) return;
    const marker = markerByIdRef.current.get(selectedFacilityId);
    if (marker) {
      marker.openPopup();
      mapRef.current.panTo(marker.getLatLng(), { animate: true });
    }
  }, [selectedFacilityId]);

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
      <div
        ref={containerRef}
        className="w-full h-72 sm:h-80 z-0"
        role="region"
        aria-label={`Interactive healthcare facility map centered on ${locationLabel}`}
        data-testid="hospital-leaflet-map"
      />
      <div className="px-3.5 py-2 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" aria-hidden="true" />
            Search center
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-700 inline-block" aria-hidden="true" />
            Hospital
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-700 inline-block" aria-hidden="true" />
            Clinic / Other
          </span>
        </div>
        <span>Map tiles © Esri • Facility data © OpenStreetMap contributors</span>
      </div>
    </div>
  );
}
