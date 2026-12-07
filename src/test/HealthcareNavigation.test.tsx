import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createCenterPopupNode,
  createFacilityPopupNode,
} from '../components/hospitalMapPopups';
import { AssessmentProvider } from '../context/AssessmentContext';
import { HealthcareNavigationPage } from '../pages/HealthcareNavigationPage';

// Mock Leaflet map component cleanly in jsdom while keeping pure popup DOM helpers real
vi.mock('../components/HospitalMap', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../components/HospitalMap')>();
  return {
    ...actual,
    HospitalMap: ({
      locationLabel,
      facilities,
    }: {
      locationLabel: string;
      facilities: Array<{ id: string; name: string }>;
    }) => (
      <div data-testid="hospital-leaflet-map">
        Map: {locationLabel} ({facilities.length} markers)
      </div>
    ),
  };
});

function renderNavPage() {
  return render(
    <MemoryRouter initialEntries={['/navigation']}>
      <AssessmentProvider>
        <HealthcareNavigationPage />
      </AssessmentProvider>
    </MemoryRouter>
  );
}

describe('HealthcareNavigationPage — Automatic Geolocation & Hospital Discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('automatically detects browser location, rounds coords, displays readable locality, and separates hospitals from clinics', async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: 51.5391823,
          longitude: -0.1425551,
          accuracy: 25,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          locationLabel: 'Camden, London, England',
          resolvedLocation: {
            displayLabel: 'Camden, London, England',
            locality: 'Camden',
            city: 'London',
            state: 'England',
          },
          center: { lat: 51.539, lng: -0.143 },
          radiusKm: 10,
          provider: 'openstreetmap',
          sourceAttribution: 'OpenStreetMap contributors',
          retrievedAt: '2026-12-06T08:00:00Z',
          hospitals: [
            {
              id: 'osm-1',
              name: 'University College Hospital',
              facilityCategory: 'hospital',
              facilityGroup: 'hospital',
              categoryLabel: 'Hospital',
              address: '235 Euston Road, London',
              coordinates: { lat: 51.5246, lng: -0.134 },
              distanceKm: 1.7,
              directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=51.5246%2C-0.134',
              contactPhone: '+44 20 3456 7890',
              website: null,
              specialties: [],
              emergencyServiceStatus: 'reported_yes',
              listingSource: 'openstreetmap',
              sourceAttribution: 'OpenStreetMap contributors',
              lastUpdated: null,
            },
            {
              id: 'osm-2',
              name: 'Camden Health Clinic',
              facilityCategory: 'clinic',
              facilityGroup: 'clinic_or_other',
              categoryLabel: 'Clinic',
              address: 'Camden High Street, London',
              coordinates: { lat: 51.538, lng: -0.142 },
              distanceKm: 0.2,
              directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=51.538%2C-0.142',
              contactPhone: null,
              website: null,
              specialties: [],
              emergencyServiceStatus: 'unverified',
              listingSource: 'openstreetmap',
              sourceAttribution: 'OpenStreetMap contributors',
              lastUpdated: null,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderNavPage();

    expect(await screen.findByText(/Searching around Camden, London, England/i)).toBeInTheDocument();
    expect(screen.getByText('University College Hospital')).toBeInTheDocument();
    expect(screen.getByText('Camden Health Clinic')).toBeInTheDocument();
    expect(screen.getByText(/Hospitals \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Clinics & Other Healthcare Facilities \(1\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/OpenStreetMap listing/i).length).toBe(2);

    // Coordinates sent to backend must be rounded to 3 decimals for privacy
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const requestedUrl = String(fetchSpy.mock.calls[0]?.[0]);
    expect(requestedUrl).toContain('lat=51.539');
    expect(requestedUrl).toContain('lng=-0.143');
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('handles geolocation permission denied cleanly and supports manual search without re-prompting', async () => {
    const user = userEvent.setup();
    const getCurrentPosition = vi.fn((_s: PositionCallback, error: PositionErrorCallback) => {
      error({
        code: 1,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
        message: 'User denied geolocation',
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          locationLabel: 'Chandigarh, India',
          resolvedLocation: { displayLabel: 'Chandigarh, India' },
          center: { lat: 30.733, lng: 76.779 },
          radiusKm: 10,
          provider: 'openstreetmap',
          sourceAttribution: 'OpenStreetMap contributors',
          retrievedAt: '2026-12-06T08:00:00Z',
          hospitals: [],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderNavPage();

    expect(await screen.findByText(/Location Access Was Denied/i)).toBeInTheDocument();
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);

    await user.type(
      screen.getByLabelText(/Search by locality, neighbourhood, town, city or postcode/i),
      'Chandigarh'
    );
    await user.click(screen.getByRole('button', { name: /^Search$/i }));

    await waitFor(() => {
      expect(screen.getByText(/No hospitals or clinics found within 10 km/i)).toBeInTheDocument();
    });
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('handles geolocation timeout and unavailable states cleanly', async () => {
    const getCurrentPosition = vi.fn((_s: PositionCallback, error: PositionErrorCallback) => {
      error({
        code: 3,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
        message: 'Timeout',
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    renderNavPage();
    expect(await screen.findByText(/Location Request Timed Out/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Location/i })).toBeInTheDocument();
  });

  it('safely renders malicious XSS payloads as plain text in Leaflet popup DOM nodes', () => {
    const maliciousLabel = '<img src=x onerror="window.__xss=1">Malicious City';
    const centerNode = createCenterPopupNode(maliciousLabel);
    expect(centerNode.querySelector('img')).toBeNull();
    expect(centerNode.querySelector('script')).toBeNull();
    expect(centerNode.textContent).toContain(maliciousLabel);

    const maliciousName = '<script>alert("xss")</script>City Hospital';
    const facilityNode = createFacilityPopupNode(maliciousName, '<b>Hospital</b>', 2.4);
    expect(facilityNode.querySelector('script')).toBeNull();
    expect(facilityNode.querySelector('b')).toBeNull();
    expect(facilityNode.textContent).toContain(maliciousName);
    expect(facilityNode.textContent).toContain('<b>Hospital</b> • ~2.4 km');
  });

  it('displays ambiguous location candidates and runs coordinate search when user confirms one', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            locationLabel: 'Springfield',
            resolvedLocation: { displayLabel: 'Springfield' },
            center: null,
            radiusKm: 10,
            provider: 'openstreetmap',
            sourceAttribution: 'OpenStreetMap contributors',
            retrievedAt: '2026-12-06T08:00:00Z',
            hospitals: [],
            ambiguousLocations: [
              { displayLabel: 'Springfield, Illinois, United States', lat: 39.7817, lng: -89.6501 },
              { displayLabel: 'Springfield, Missouri, United States', lat: 37.209, lng: -93.2923 },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            locationLabel: 'Springfield, Illinois, United States',
            resolvedLocation: { displayLabel: 'Springfield, Illinois, United States' },
            center: { lat: 39.782, lng: -89.65 },
            radiusKm: 10,
            provider: 'openstreetmap',
            sourceAttribution: 'OpenStreetMap contributors',
            retrievedAt: '2026-12-06T08:01:00Z',
            hospitals: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    renderNavPage();

    await user.type(
      screen.getByLabelText(/Search by locality, neighbourhood, town, city or postcode/i),
      'Springfield'
    );
    await user.click(screen.getByRole('button', { name: /^Search$/i }));

    expect(
      await screen.findByText(/Multiple locations matched/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/No hospitals or clinics found/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Springfield, Illinois, United States/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
    expect(String(fetchSpy.mock.calls[1]?.[0])).toContain('lat=39.782');
    expect(String(fetchSpy.mock.calls[1]?.[0])).toContain('lng=-89.65');
  });
});
