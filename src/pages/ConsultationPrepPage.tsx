import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FlaskConical,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAssessment } from '../context/AssessmentContext';
import { SYMPTOM_CATALOG } from '../data/symptoms';
import { exportConsultationPdf } from '../utils/pdfExport';

const DEFAULT_QUESTIONS = [
  'What are the most likely explanations for these symptoms?',
  'What tests or examinations do you recommend next?',
  'Which warning signs should prompt urgent or emergency follow-up?',
];

export function ConsultationPrepPage() {
  const { assessment, evaluation, isSyntheticDemoSession } = useAssessment();
  const location = useLocation();
  const routeState = location.state as { demoGoal?: string } | null;
  const [visitGoal, setVisitGoal] = useState(routeState?.demoGoal ?? '');
  const [currentMedicationsNote, setCurrentMedicationsNote] = useState('');
  const [allergiesNote, setAllergiesNote] = useState('');
  const [questions, setQuestions] = useState<string[]>(
    evaluation?.clinicianQuestions.length ? evaluation.clinicianQuestions : DEFAULT_QUESTIONS
  );
  const [newQuestion, setNewQuestion] = useState('');
  const [exportedMessage, setExportedMessage] = useState('');

  const selectedSymptomLabels = assessment.selectedSymptomIds.map(
    (id) => SYMPTOM_CATALOG.find((s) => s.id === id)?.label ?? id
  );

  const handleAddQuestion = () => {
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    setQuestions((prev) => [...prev, trimmed]);
    setNewQuestion('');
  };

  const handleExportPdf = async () => {
    await exportConsultationPdf({
      assessment,
      evaluation,
      visitGoal,
      currentMedicationsNote,
      allergiesNote,
      customQuestions: questions,
    });
    setExportedMessage('PDF consultation summary generated locally in your browser.');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Doctor Visit Readiness
          </p>
          <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">
            Doctor Consultation Preparation
          </h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Organize your session notes and questions into a clean, printable PDF summary to share
            with your clinician. Everything stays locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-xs cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export PDF Summary
        </button>
      </div>

      {isSyntheticDemoSession && (
        <div
          role="note"
          className="bg-[#0B1F3A] text-slate-100 rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5"
        >
          <FlaskConical className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
          <span>
            <strong>Synthetic Demonstration Report:</strong> Populated with fictional demo inputs
            for hackathon evaluation — not real patient information.
          </span>
        </div>
      )}

      {exportedMessage && (
        <div
          role="status"
          className="bg-teal-50 border border-teal-200 text-teal-900 rounded-lg px-4 py-3 text-sm flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          {exportedMessage}
        </div>
      )}

      {/* Session Symptom Summary Preview */}
      <div className="clinical-card p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0B1F3A] flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-700" aria-hidden="true" />
            Included from Current Session
          </h2>
          <Link to="/questionnaire" className="text-xs font-semibold text-teal-700 hover:underline">
            {selectedSymptomLabels.length > 0 ? 'Edit symptoms' : 'Add symptoms'}
          </Link>
        </div>

        {selectedSymptomLabels.length > 0 ? (
          <div className="text-sm text-slate-700 space-y-1">
            <p>
              <strong>Symptoms:</strong> {selectedSymptomLabels.join(', ')}
            </p>
            <p>
              <strong>Timeline:</strong> Duration {assessment.duration || 'not set'} • Severity{' '}
              {assessment.severity || 'not set'} • Onset {assessment.onset || 'not set'}
            </p>
            {evaluation && (
              <p>
                <strong>Care-Level Guidance:</strong> {evaluation.careLevelTitle}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No symptoms selected yet. You can still customize your visit goal and questions below,
            or complete the Symptom Questionnaire first.
          </p>
        )}
      </div>

      {/* Additional Visit Notes */}
      <div className="clinical-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0B1F3A]">
          Optional Consultation Notes (Local Browser Memory Only)
        </h2>

        <div>
          <label htmlFor="visit-goal" className="block text-sm font-medium text-slate-700 mb-1">
            Main goal for your appointment
          </label>
          <input
            id="visit-goal"
            type="text"
            maxLength={200}
            value={visitGoal}
            onChange={(e) => setVisitGoal(e.target.value)}
            placeholder="e.g. Understand persistent headaches and discuss whether any tests are needed"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="meds-note" className="block text-sm font-medium text-slate-700 mb-1">
              Current medications or supplements (for your doctor)
            </label>
            <textarea
              id="meds-note"
              rows={3}
              maxLength={300}
              value={currentMedicationsNote}
              onChange={(e) => setCurrentMedicationsNote(e.target.value)}
              placeholder="List names/schedules you want to review with your doctor..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="allergies-note" className="block text-sm font-medium text-slate-700 mb-1">
              Known allergies (medications, foods, environmental)
            </label>
            <textarea
              id="allergies-note"
              rows={3}
              maxLength={300}
              value={allergiesNote}
              onChange={(e) => setAllergiesNote(e.target.value)}
              placeholder="e.g. Penicillin, latex, or none known..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Questions Checklist */}
      <div className="clinical-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0B1F3A]">
          Questions to Ask Your Doctor ({questions.length})
        </h2>

        <ul className="space-y-2">
          {questions.map((q, idx) => (
            <li
              key={`${q}-${idx}`}
              className="flex items-start justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800"
            >
              <span>
                {idx + 1}. {q}
              </span>
              <button
                type="button"
                aria-label={`Remove question ${idx + 1}`}
                onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex gap-2">
          <input
            type="text"
            aria-label="Add custom question for clinician"
            maxLength={200}
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddQuestion();
              }
            }}
            placeholder="Add another question for your doctor..."
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
