import { getCountryConfig } from '../data/countries';
import { FOLLOW_UP_QUESTIONS, SYMPTOM_CATALOG } from '../data/symptoms';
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
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > 770) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (text: string) => {
    ensureSpace(30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(11, 31, 58);
    doc.text(text, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
  };

  const addParagraph = (text: string, fontSize = 10, color: [number, number, number] = [30, 41, 59]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    ensureSpace(lines.length * (fontSize + 4) + 8);
    doc.text(lines, margin, y);
    y += lines.length * (fontSize + 4) + 6;
  };

  // Header Banner
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 74, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('MediSense AI — Doctor Consultation Summary', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(204, 251, 241);
  doc.text(
    'Patient-prepared educational summary • NOT a medical diagnosis • Generated locally in browser',
    margin,
    56
  );

  y = 96;

  // Clinical Safety Banner
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(13, 148, 136);
  doc.roundedRect(margin, y, maxWidth, 38, 4, 4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 118, 110);
  doc.text('IMPORTANT CLINICAL NOTICE', margin + 10, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(
    'This summary organizes self-reported information for discussion with a licensed clinician. It is not a diagnosis.',
    margin + 10,
    y + 28
  );
  y += 56;

  // Session Metadata
  const country = getCountryConfig(payload.assessment.countryCode);
  addHeading('1. Context & Overview');
  addParagraph(
    `Prepared: ${new Date().toLocaleString()} | Age Range: ${payload.assessment.ageRange || 'Not specified'} | Region: ${country.name} (Emergency: ${country.primaryEmergency.number})`
  );
  if (payload.visitGoal.trim()) {
    addParagraph(`Primary Goal for Visit: ${payload.visitGoal.trim()}`);
  }

  // Reported Symptoms
  addHeading('2. Reported Symptoms & Timeline');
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

  // Follow-up answers
  const answeredFollowUps = Object.entries(payload.assessment.followUpAnswers).filter(
    ([, val]) => val && val !== 'skipped'
  );
  if (answeredFollowUps.length > 0) {
    addHeading('3. Follow-Up Responses');
    for (const [qId, val] of answeredFollowUps) {
      const q = FOLLOW_UP_QUESTIONS.find((item) => item.id === qId);
      const opt = q?.options.find((o) => o.value === val);
      addParagraph(`• ${q?.question ?? qId}\n  Answer: ${opt?.label ?? val}`);
    }
  }

  // Safety Guidance Summary
  if (payload.evaluation) {
    addHeading('4. Safety & Care-Level Guidance');
    addParagraph(`Suggested Care Level: ${payload.evaluation.careLevelTitle}`);
    addParagraph(payload.evaluation.careLevelSummary);
    if (payload.evaluation.triggeredWarnings.length > 0) {
      addParagraph(
        `Warning Signs Flagged: ${payload.evaluation.triggeredWarnings.map((w) => w.title).join(', ')}`,
        10,
        [185, 28, 28]
      );
    } else {
      addParagraph('Predefined Emergency Warning Signs Flagged: None reported (not a guarantee of safety).');
    }
  }

  // Background Notes
  if (payload.currentMedicationsNote.trim() || payload.allergiesNote.trim()) {
    addHeading('5. Medications & Allergies (Self-Reported)');
    if (payload.currentMedicationsNote.trim()) {
      addParagraph(`Current Medications: ${payload.currentMedicationsNote.trim()}`);
    }
    if (payload.allergiesNote.trim()) {
      addParagraph(`Known Allergies: ${payload.allergiesNote.trim()}`);
    }
  }

  // Questions for Clinician
  const questions = payload.customQuestions.filter((q) => q.trim().length > 0);
  if (questions.length > 0) {
    addHeading('6. Questions to Ask Your Clinician');
    questions.forEach((q, idx) => {
      addParagraph(`${idx + 1}. ${q.trim()}`);
    });
  }

  doc.save('medisense-consultation-summary.pdf');
}
