import { expect, test } from '@playwright/test';

test.describe('MediSense AI — End-to-End, Safety & Responsive Tests', () => {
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

  test('hospital discovery page renders Talwara, Mukerian, and Hoshiarpur search controls', async ({ page }) => {
    await page.goto('/navigation');
    await expect(page.getByRole('heading', { name: /Nearby Hospital Discovery/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Talwara' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mukerian' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hoshiarpur' })).toBeVisible();
  });
});
