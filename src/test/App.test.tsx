import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AssessmentProvider } from '../context/AssessmentContext';

// Mock jspdf save so PDF export can be tested cleanly in jsdom
vi.mock('jspdf', () => {
  const saveMock = vi.fn();
  class MockJsPDF {
    internal = { pageSize: { getWidth: () => 595, getHeight: () => 842 } };
    setFillColor = vi.fn();
    rect = vi.fn();
    roundedRect = vi.fn();
    setDrawColor = vi.fn();
    line = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    setTextColor = vi.fn();
    text = vi.fn();
    splitTextToSize = vi.fn((text: string) => [text]);
    addPage = vi.fn();
    save = saveMock;
  }
  return { jsPDF: MockJsPDF };
});

function renderAt(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AssessmentProvider>
        <AppRoutes />
      </AssessmentProvider>
    </MemoryRouter>
  );
}

describe('MediSense AI — Functional UI Integration Tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('renders Landing Page with non-diagnostic disclaimer and India 112/102 emergency info', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: /MediSense AI/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Skip to main content/i })).toBeInTheDocument();
    expect(screen.getAllByText(/not a medical diagnosis/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/112/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/102/).length).toBeGreaterThan(0);
  });

  it('completes routine multi-symptom assessment, skips a follow-up, generates summary, and resets without using localStorage', async () => {
    const user = userEvent.setup();
    renderAt('/questionnaire');

    // Step 1: Age, duration, severity (wait for lazy-loaded route)
    await user.selectOptions(
      await screen.findByLabelText(/Age Range/i, {}, { timeout: 5000 }),
      '30-44'
    );
    await user.selectOptions(screen.getByLabelText(/How long have symptoms been present/i), '1-3-days');
    await user.click(screen.getByRole('button', { name: /Mild/i }));
    await user.click(screen.getByRole('button', { name: /Next: Select Symptoms/i }));

    // Step 2: Multi-select symptoms
    await user.click(screen.getByRole('button', { name: /^Headache/i }));
    await user.click(screen.getByRole('button', { name: /^Fatigue/i }));
    await user.click(screen.getByRole('button', { name: /Next: Follow-Up Questions/i }));

    // Step 3: Skip first follow-up and complete
    const skipButtons = screen.getAllByRole('button', { name: /Skip/i });
    await user.click(skipButtons[0]!);
    await user.click(screen.getByRole('button', { name: /Generate Assessment Summary/i }));

    // Results page — verify redesigned 12-section clinical report headings
    expect(await screen.findByText(/Structured Care & Consultation Guidance/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /1\. Assessment Summary/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /2\. Recommended Urgency/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /6\. Triggered Safety Rules/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /7\. Why Each Rule Was Triggered/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /8\. Missing Information/i })).toBeInTheDocument();
    expect(screen.getAllByText(/rule-skipped-safety-screening/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Headache, Fatigue or low energy/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Not a Medical Diagnosis:/i)).toBeInTheDocument();

    // Verify ZERO browser storage writes
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);

    // Reset session
    const resetButtons = screen.getAllByRole('button', { name: /^Reset$/i });
    await user.click(resetButtons[0]!);
    expect(
      await screen.findByRole('heading', { name: /Organize your symptoms/i })
    ).toBeInTheDocument();
  });

  it('immediately halts questionnaire and shows Emergency Guidance screen on red-flag selection', async () => {
    const user = userEvent.setup();
    renderAt('/questionnaire');

    await user.selectOptions(await screen.findByLabelText(/Age Range/i), '45-64');
    await user.selectOptions(screen.getByLabelText(/How long have symptoms been present/i), 'less-than-24h');
    await user.click(screen.getByRole('button', { name: /Moderate/i }));
    await user.click(screen.getByRole('button', { name: /Next: Select Symptoms/i }));

    await user.click(screen.getByRole('button', { name: /Severe difficulty breathing/i }));

    expect(await screen.findByTestId('emergency-guidance-screen')).toBeInTheDocument();
    expect(screen.getByText(/Seek Emergency Medical Assistance Now/i)).toBeInTheDocument();
    expect(screen.getByText(/cannot dispatch an ambulance/i)).toBeInTheDocument();
    expect(screen.getAllByText(/112/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/102/).length).toBeGreaterThan(0);
  });

  it('exports consultation summary PDF on Consultation Prep page', async () => {
    const user = userEvent.setup();
    renderAt('/consultation');

    await user.type(
      await screen.findByLabelText(/Main goal for your appointment/i),
      'Discuss recurring headaches'
    );
    await user.click(screen.getByRole('button', { name: /Export PDF Summary/i }));

    expect(
      await screen.findByText(/PDF consultation summary generated locally in your browser/i)
    ).toBeInTheDocument();
  });

  it('searches MedlinePlus Health Library and renders results and graceful fallback states', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          query: 'Hypertension',
          total: 1,
          source: 'MedlinePlus (U.S. National Library of Medicine, NIH)',
          attribution: 'Health topic summaries provided by MedlinePlus Web Service.',
          results: [
            {
              title: 'High Blood Pressure',
              url: 'https://medlineplus.gov/highbloodpressure.html',
              snippet: 'Blood pressure is the force of your blood pushing against the walls of your arteries.',
              organization: 'National Library of Medicine',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderAt('/library');
    await user.click(await screen.findByRole('button', { name: 'Hypertension' }));

    await waitFor(() => {
      expect(screen.getByText('High Blood Pressure')).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Read on MedlinePlus/i })).toHaveAttribute(
      'href',
      'https://medlineplus.gov/highbloodpressure.html'
    );
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('runs Guided Demo synthetic emergency and routine scenarios without implying real patients or using localStorage', async () => {
    const user = userEvent.setup();
    renderAt('/demo');

    expect(await screen.findByRole('heading', { name: /Guided Product Demonstration/i })).toBeInTheDocument();
    expect(screen.getByText(/Synthetic Demonstration Disclosure/i)).toBeInTheDocument();
    expect(screen.getAllByText(/does not represent a real patient/i).length).toBeGreaterThan(0);

    // Trigger Synthetic Emergency Scenario (Step 4)
    await user.click(screen.getByRole('button', { name: /Trigger Synthetic Emergency/i }));
    expect(await screen.findByTestId('emergency-guidance-screen')).toBeInTheDocument();
    expect(screen.getByText(/Seek Emergency Medical Assistance Now/i)).toBeInTheDocument();

    // Reset and run Synthetic Routine Summary (Step 5)
    await user.click(screen.getByRole('button', { name: /Clear Session & Start Over/i }));
    renderAt('/demo');
    await user.click(await screen.findByRole('button', { name: /View Synthetic Summary/i }));
    expect(await screen.findByText(/Synthetic Demonstration Summary:/i)).toBeInTheDocument();
    expect(screen.getByText(/Structured Care & Consultation Guidance/i)).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
  });
});
