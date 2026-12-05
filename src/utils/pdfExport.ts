import { getCountryConfig } from '../data/countries';
import { getRelevantFollowUpQuestions, SYMPTOM_CATALOG } from '../data/symptoms';
import type { AssessmentInput, SafetyEvaluationResult } from '../types/assessment';

export interface ConsultationPdfPayload {
  assessment: AssessmentInput;
  evaluation: SafetyEvaluationResult | null;
  visitGoal: string;
  currentMedicationsNote: string;
  allergiesNote: string;
  customQuestions: string[];
}

export async function exportConsultationPdf(payload: ConsultationPdfPayload): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const bottomMargin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const startNewPage = () => {
    doc.addPage();
    y = 48;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - bottomMargin) {
      startNewPage();
    }
  };

  const addHeading = (text: string) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(text, margin, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  /**
   * Line-by-line paginated paragraph renderer so long multipage reports
   * never clip or overflow outside page boundaries.
   */
  const addParagraph = (
    text: string,
    fontSize = 9.5,
    color: [number, number, number] = [30, 41, 59]
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lineHeight = fontSize + 4;
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight + 2);
      doc.text(line, margin, y);
      y += lineHeight;
    }
    y += 5;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 72, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('MediSense AI — Doctor Consultation Summary', margin, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(204, 251, 241);
  doc.text(
    'Patient-prepared educational report • NOT a medical diagnosis • Rules pending clinical approval',
    margin,
    54
  );

  y = 92;

  const country = getCountryConfig(payload.assessment.countryCode);
  const reportTimestamp = payload.evaluation?.evaluatedAt
    ? new Date(payload.evaluation.evaluatedAt).toLocaleString()
    : new Date().toLocaleString();

  // 1. Report Overview & Timestamp
  addHeading('1. Report Overview & Metadata');
  addParagraph(
    `Report Timestamp: ${reportTimestamp} | Age Range: ${payload.assessment.ageRange || 'Not specified'} | Region: ${country.name}`
  );
  if (payload.visitGoal.trim()) {
    addParagraph(`Primary Visit Goal: ${payload.visitGoal.trim()}`);
  }

  // 2. Patient-Provided Symptoms & Timeline
  addHeading('2. Patient-Provided Symptoms & Timeline');
  const selectedIds = Array.from(
    new Set([payload.assessment.mainSymptomId, ...payload.assessment.selectedSymptomIds].filter(Boolean))
  );
  if (selectedIds.length > 0) {
    const labels = selectedIds.map((id) => SYMPTOM_CATALOG.find((s) => s.id === id)?.label ?? id);
    addParagraph(`Selected Symptoms: ${labels.join(', ')}`);
  } else {
    addParagraph('Selected Symptoms: None selected during session.');
  }
  addParagraph(
    `Duration: ${payload.assessment.duration || 'Not specified'} | Severity: ${payload.assessment.severity || 'Not specified'} | Onset: ${payload.assessment.onset || 'Not specified'}`
  );
  if (payload.assessment.customSymptomNotes.trim()) {
    addParagraph(`Additional Notes: ${payload.assessment.customSymptomNotes.trim()}`);
  }

  // 3. Follow-Up Responses (preserving Answered / Skipped / Unanswered states)
  const relevantQuestions = getRelevantFollowUpQuestions(
    selectedIds,
    payload.assessment.ageRange
  );
  if (relevantQuestions.length > 0) {
    addHeading('3. Relevant Follow-Up Responses');
    for (const q of relevantQuestions) {
      const val = payload.assessment.followUpAnswers[q.id];
      const stateLabel =
        val === 'skipped'
          ? 'Explicitly skipped'
          : val
            ? (q.options.find((o) => o.value === val)?.label ?? val)
            : 'Unanswered';
      addParagraph(`• ${q.question} — [${stateLabel}]`);
    }
  }

  // 4. Deterministic Safety Reasoning, Triggered Rule IDs & Incomplete Screening
  if (payload.evaluation) {
    addHeading('4. Recommended Urgency & Triggered Safety Rules');
    addParagraph(
      `Prototype Urgency Category: ${payload.evaluation.urgencyCategory.toUpperCase()} — ${payload.evaluation.careLevelTitle}`
    );
    addParagraph(payload.evaluation.careLevelSummary);

    if (payload.evaluation.triggeredRules.length > 0) {
      addParagraph('Triggered Deterministic Rules (All Pending Clinical Approval):', 9.5, [15, 23, 42]);
      for (const rule of payload.evaluation.triggeredRules) {
        addParagraph(
          `• [${rule.ruleId} v${rule.version}] (${rule.category}) — Matched: ${rule.matchedInput}. Rationale: ${rule.explanation}`
        );
      }
    }

    if (
      payload.evaluation.unansweredSafetyQuestions.length > 0 ||
      payload.evaluation.skippedSafetyQuestions.length > 0
    ) {
      addHeading('5. Incomplete Safety Screening Details');
      if (payload.evaluation.unansweredSafetyQuestions.length > 0) {
        addParagraph(
          `Unanswered Safety-Critical Questions (${payload.evaluation.unansweredSafetyQuestions.length}): ${payload.evaluation.unansweredSafetyQuestions.join(' | ')}`,
          9.5,
          [180, 83, 9]
        );
      }
      if (payload.evaluation.skippedSafetyQuestions.length > 0) {
        addParagraph(
          `Explicitly Skipped Safety-Critical Questions (${payload.evaluation.skippedSafetyQuestions.length}): ${payload.evaluation.skippedSafetyQuestions.join(' | ')}`,
          9.5,
          [180, 83, 9]
        );
      }
    }
  }

  // 6. Medications & Allergies
  if (payload.currentMedicationsNote.trim() || payload.allergiesNote.trim()) {
    addHeading('6. Medications & Allergies (Self-Reported)');
    if (payload.currentMedicationsNote.trim()) {
      addParagraph(`Current Medications: ${payload.currentMedicationsNote.trim()}`);
    }
    if (payload.allergiesNote.trim()) {
      addParagraph(`Known Allergies: ${payload.allergiesNote.trim()}`);
    }
  }

  // 7. Clinician Questions
  const questions = payload.customQuestions.filter((q) => q.trim().length > 0);
  if (questions.length > 0) {
    addHeading('7. Questions to Ask Your Clinician');
    questions.forEach((q, idx) => {
      addParagraph(`${idx + 1}. ${q.trim()}`);
    });
  }

  // 8. Emergency Guidance & Clinical Disclaimer
  addHeading('8. Emergency Guidance & Clinical Limitations');
  addParagraph(
    `Emergency Services (${country.name}): Dial ${country.primaryEmergency.number} (${country.primaryEmergency.label})${
      country.code === 'IN' ? ' or 102 (National Ambulance Service)' : ''
    }. MediSense AI cannot dispatch an ambulance or contact emergency services.`,
    9.5,
    [185, 28, 28]
  );
  addParagraph(
    'Clinical Disclaimer: MediSense AI is an informational prototype for symptom structuring and consultation preparation. It is NOT clinically validated, is NOT a diagnostic medical device, and does NOT replace evaluation by a licensed healthcare professional.',
    9,
    [71, 85, 105]
  );

  doc.save('medisense-consultation-summary.pdf');
}
