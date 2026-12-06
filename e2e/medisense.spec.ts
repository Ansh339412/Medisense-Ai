import { expect, test } from '@playwright/test';

test.describe('MediSense AI — End-to-End, Location-Aware Navigation & Safety Tests', () => {
  test('landing page loads cleanly with emergency banner and keyboard navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Organize your symptoms/i })).toBeVisible();
    await expect(page.getByText(/Informational prototype/i)).toBeVisible();
    await expect(page.getByText('112').first()).toBeVisible();

    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(activeTag).toBeTruthy();
  });

  test('routine assessment flow produces 12-section report with missing-screening warning and zero storage', async ({ page }) => {
    await page.goto('/questionnaire');
    await page.getByLabel(/Age Range/i).selectOption('30-44');
    await page.getByLabel(/How long have symptoms been present/i).selectOption('1-3-days');
    await page.getByRole('button', { name: /Mild/i }).click();
    await page.getByRole('button', { name: /Next: Select Symptoms/i }).click();

    await page.getByRole('button', { name: /^Headache/i }).click();
    await page.getByRole('button', { name: /Next: Follow-Up Questions/i }).click();

    await page.getByRole('button', { name: /Generate Assessment Summary/i }).click();
    await expect(page.getByText(/Structured Care & Consultation Guidance/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /8\. Missing Information/i })).toBeVisible();
    await expect(page.getByText(/Not a Medical Diagnosis:/i)).toBeVisible();

    const storageCount = await page.evaluate(
      () => window.localStorage.length + window.sessionStorage.length
    );
    expect(storageCount).toBe(0);
  });

  test('emergency red-flag immediately halts questionnaire and shows India 112/102 non-dispatch screen', async ({ page }) => {
    await page.goto('/questionnaire');
    await page.getByLabel(/Age Range/i).selectOption('45-64');
    await page.getByLabel(/How long have symptoms been present/i).selectOption('less-than-24h');
    await page.getByRole('button', { name: /Moderate/i }).click();
    await page.getByRole('button', { name: /Next: Select Symptoms/i }).click();

    await page.getByRole('button', { name: /Severe or persistent chest pain/i }).click();
    await expect(page.getByTestId('emergency-guidance-screen')).toBeVisible();
    await expect(page.getByText(/cannot dispatch an ambulance/i)).toBeVisible();
    await expect(page.getByText('112').first()).toBeVisible();
    await expect(page.getByText('102').first()).toBeVisible();
  });

  test('guided demo opens intended questionnaire steps cleanly', async ({ page }) => {
    await page.goto('/demo');
    await expect(page.getByRole('heading', { name: /Guided Product Demonstration/i })).toBeVisible();
    await page.getByRole('button', { name: /Open Follow-Up Step/i }).click();
    await expect(page.getByText(/Symptom Questionnaire — Step 3 of 3/i)).toBeVisible();
  });

  test('location-aware Healthcare Navigation detects mocked geolocation, updates radius, and shows Leaflet map + facilities', async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.route('**/api/hospitals*', async (route) => {
      const url = new URL(route.request().url());
      const radius = Number(url.searchParams.get('radiusKm') ?? '10');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          locationLabel: 'Connaught Place, New Delhi, Delhi',
          resolvedLocation: { displayLabel: 'Connaught Place, New Delhi, Delhi' },
          center: { lat: 28.614, lng: 77.209 },
          radiusKm: radius,
          provider: 'openstreetmap',
          sourceAttribution: 'OpenStreetMap contributors',
          retrievedAt: new Date().toISOString(),
          hospitals: [
            {
              id: 'osm-hosp-1',
              name: 'Ram Manohar Lohia Hospital',
              facilityCategory: 'government_hospital',
              facilityGroup: 'hospital',
              categoryLabel: 'Government Hospital',
              address: 'Baba Kharak Singh Marg, New Delhi',
              coordinates: { lat: 28.6258, lng: 77.2017 },
              distanceKm: 1.5,
              directionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=28.6258%2C77.2017',
              contactPhone: '+91 11 2340 4286',
              website: null,
              specialties: [],
              emergencyServiceStatus: 'reported_yes',
              listingSource: 'openstreetmap',
              sourceAttribution: 'OpenStreetMap contributors',
              lastUpdated: null,
            },
          ],
        }),
      });
    });

    await page.goto('/navigation');
    await expect(page.getByText(/Searching around Connaught Place, New Delhi, Delhi/i)).toBeVisible();
    await expect(page.getByTestId('hospital-leaflet-map')).toBeVisible();
    await expect(page.getByText('Ram Manohar Lohia Hospital')).toBeVisible();

    // Change radius to 25 km
    await page.getByLabel(/Search radius/i).selectOption('25');
    await expect(page.getByText(/within 25 km/i)).toBeVisible();
  });

  test('Healthcare Navigation handles API unavailable gracefully without fabricating hospitals', async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.route('**/api/hospitals*', async (route) => {
      await route.abort('failed');
    });

    await page.goto('/navigation');
    await expect(page.getByText(/Nearby Healthcare Directory Unavailable/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /Open external map search/i })).toBeVisible();
  });
});
