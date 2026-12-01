import { expect, test } from '@playwright/test';

test.describe('MediSense AI — End-to-End, Safety & Responsive Tests', () => {
  test('landing page loads cleanly with emergency banner and keyboard navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /MediSense AI/i })).toBeVisible();
    await expect(page.getByText(/Educational tool only/i)).toBeVisible();
    await expect(page.getByText('112').first()).toBeVisible();

    // Keyboard navigation sanity check
    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(activeTag).toBeTruthy();
  });

  test('routine assessment flow produces non-diagnostic summary and preserves zero localStorage', async ({ page }) => {
    await page.goto('/questionnaire');
    await page.getByLabel(/Age Range/i).selectOption('30-44');
    await page.getByLabel(/How long have symptoms been present/i).selectOption('1-3-days');
    await page.getByRole('button', { name: /Mild/i }).click();
    await page.getByRole('button', { name: /Next: Select Symptoms/i }).click();

    await page.getByRole('button', { name: /^Headache/i }).click();
    await page.getByRole('button', { name: /Next: Follow-Up Questions/i }).click();

    await page.getByRole('button', { name: /Generate Assessment Summary/i }).click();
    await expect(page.getByText(/Structured Care & Consultation Guidance/i)).toBeVisible();
    await expect(page.getByText(/Not a Medical Diagnosis:/i)).toBeVisible();

    const localStorageCount = await page.evaluate(() => window.localStorage.length);
    expect(localStorageCount).toBe(0);
  });

  test('emergency red-flag immediately halts questionnaire and shows India 112/102 numbers', async ({ page }) => {
    await page.goto('/questionnaire');
    await page.getByLabel(/Age Range/i).selectOption('45-64');
    await page.getByLabel(/How long have symptoms been present/i).selectOption('less-than-24h');
    await page.getByRole('button', { name: /Moderate/i }).click();
    await page.getByRole('button', { name: /Next: Select Symptoms/i }).click();

    await page.getByRole('button', { name: /Severe or persistent chest pain/i }).click();
    await expect(page.getByTestId('emergency-guidance-screen')).toBeVisible();
    await expect(page.getByText(/Seek Emergency Medical Assistance Now/i)).toBeVisible();
    await expect(page.getByText('112').first()).toBeVisible();
    await expect(page.getByText('102').first()).toBeVisible();
  });

  test('AI Health Explainer works in graceful fallback mode with synthetic prompt', async ({ page }) => {
    await page.goto('/explainer');
    await expect(page.getByRole('heading', { name: /AI Health Explainer/i })).toBeVisible();
    await page.getByRole('button', { name: /How does blood pressure work/i }).click();
    await expect(page.getByText(/systolic pressure/i)).toBeVisible();
  });

  test('Health Information Library handles search and displays attribution or graceful fallback', async ({ page }) => {
    await page.goto('/library');
    await expect(page.getByRole('heading', { name: /Health Information Library/i })).toBeVisible();
    await page.getByRole('button', { name: 'Fever' }).click();
    // Either live MedlinePlus results OR graceful fallback must render cleanly
    await expect(
      page.getByText(/National Library of Medicine|MedlinePlus/i).first()
    ).toBeVisible({ timeout: 15_000 });
  });
});
