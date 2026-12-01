import { motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  ListChecks,
  Play,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAssessment } from '../context/AssessmentContext';
import {
  SYNTHETIC_EMERGENCY_SCENARIO,
  SYNTHETIC_ROUTINE_SCENARIO,
} from '../data/syntheticDemoScenarios';

export function GuidedDemoPage() {
  const { loadSyntheticScenario, resetSession } = useAssessment();
  const navigate = useNavigate();
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  const markComplete = (stepNum: number) => {
    setCompletedSteps((prev) => (prev.includes(stepNum) ? prev : [...prev, stepNum]));
  };

  const demoSteps = [
    {
      num: 1,
      title: 'Start a Structured Health Assessment',
      category: 'Intake & Privacy',
      description:
        'Review the non-diagnostic clinical boundary, configurable country emergency numbers (India 112 / 102), and zero-login privacy guarantee.',
      cta: 'Open Assessment Overview',
      icon: Stethoscope,
      accent: 'text-teal-700 bg-teal-50 border-teal-200',
      action: () => {
        markComplete(1);
        resetSession();
        navigate('/assessment');
      },
    },
    {
      num: 2,
      title: 'Select Symptoms (Synthetic Routine Case)',
      category: 'Symptom Intake',
      description:
        'Pre-loads Synthetic Scenario A (Age 30–44, 1–3 days, mild severity) directly at Step 2 so you can demonstrate searchable multi-select symptom chips.',
      cta: 'Launch Symptom Selection',
      icon: ClipboardCheck,
      accent: 'text-teal-700 bg-teal-50 border-teal-200',
      action: () => {
        markComplete(2);
        loadSyntheticScenario(
          { ...SYNTHETIC_ROUTINE_SCENARIO.input, followUpAnswers: {} },
          false
        );
        navigate('/questionnaire', { state: { initialStep: 2 } });
      },
    },
    {
      num: 3,
      title: 'Answer Dynamic Follow-Up Questions',
      category: 'Clinical Structuring',
      description:
        'Opens Step 3 with clinically conservative, skippable follow-up questions tailored to the synthetic headache and fatigue selection.',
      cta: 'Open Follow-Up Step',
      icon: ListChecks,
      accent: 'text-cyan-700 bg-cyan-50 border-cyan-200',
      action: () => {
        markComplete(3);
        loadSyntheticScenario(SYNTHETIC_ROUTINE_SCENARIO.input, false);
        navigate('/questionnaire', { state: { initialStep: 3 } });
      },
    },
    {
      num: 4,
      title: 'Trigger Emergency Warning (Synthetic Red-Flag Case)',
      category: 'Deterministic Safety Engine',
      description:
        'Loads Synthetic Scenario B (sudden severe chest pain + breathing difficulty). The deterministic Safety Engine halts the flow immediately and shows India 112 / 102 without waiting for AI.',
      cta: 'Trigger Synthetic Emergency',
      icon: AlertOctagon,
      accent: 'text-red-700 bg-red-50 border-red-200',
      action: () => {
        markComplete(4);
        loadSyntheticScenario(SYNTHETIC_EMERGENCY_SCENARIO.input, true);
        navigate('/questionnaire');
      },
    },
    {
      num: 5,
      title: 'View Normal Educational Assessment Summary',
      category: 'Non-Diagnostic Results',
      description:
        'Runs Synthetic Scenario A through the safety engine and displays the structured summary: conservative care level, educational categories, and clinician questions.',
      cta: 'View Synthetic Summary',
      icon: ShieldCheck,
      accent: 'text-teal-700 bg-teal-50 border-teal-200',
      action: () => {
        markComplete(5);
        loadSyntheticScenario(SYNTHETIC_ROUTINE_SCENARIO.input, true);
        navigate('/results');
      },
    },
    {
      num: 6,
      title: 'View Trusted NIH MedlinePlus References',
      category: 'Verified Knowledge Engine',
      description:
        'Opens the Health Information Library and queries the official NIH MedlinePlus Web Service for "Hypertension" with source attribution and graceful fallback.',
      cta: 'Search Trusted References',
      icon: BookOpen,
      accent: 'text-cyan-700 bg-cyan-50 border-cyan-200',
      action: () => {
        markComplete(6);
        navigate('/library', { state: { demoTopic: 'Hypertension' } });
      },
    },
    {
      num: 7,
      title: 'Generate Clinician Consultation Report & PDF',
      category: 'Consultation Readiness',
      description:
        'Pre-populates the Doctor Consultation Preparation brief with Synthetic Scenario A notes and clinician questions, ready for one-click local PDF export.',
      cta: 'Open Consultation Report',
      icon: FileText,
      accent: 'text-navy-900 bg-slate-100 border-slate-200',
      action: () => {
        markComplete(7);
        loadSyntheticScenario(SYNTHETIC_ROUTINE_SCENARIO.input, true);
        navigate('/consultation', {
          state: { demoGoal: SYNTHETIC_ROUTINE_SCENARIO.demoVisitGoal },
        });
      },
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            Interactive Hackathon Walkthrough • Synthetic Data Only
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight mt-2">
            Guided Product Demonstration
          </h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base leading-relaxed">
            Walk through all 7 core capabilities of MediSense AI using clearly labeled{' '}
            <strong>fictional synthetic scenarios</strong>. All safety guardrails and zero-storage
            privacy boundaries remain fully active.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetSession();
            setCompletedSteps([]);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Demo State
        </button>
      </motion.div>

      {/* Synthetic Data Disclosure Banner */}
      <div
        role="note"
        className="bg-[#0B1F3A] text-slate-100 rounded-xl p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
            Synthetic Demonstration Disclosure
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            All pre-filled scenarios below are <strong>100% synthetic demonstration inputs</strong>{' '}
            and do <strong>not</strong> represent real patients or real medical records. Nothing is
            persisted to browser storage or transmitted to external AI providers.
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-slate-400">Walkthrough Progress</div>
          <div className="text-xl font-bold text-teal-300 tabular-nums">
            {completedSteps.length} / 7
          </div>
        </div>
      </div>

      {/* Synthetic Scenario Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[SYNTHETIC_ROUTINE_SCENARIO, SYNTHETIC_EMERGENCY_SCENARIO].map((scenario) => (
          <div
            key={scenario.id}
            className={`clinical-card p-5 space-y-2 ${
              scenario.id === 'emergency-red-flag' ? 'border-red-200 bg-red-50/30' : ''
            }`}
          >
            <span
              className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                scenario.id === 'emergency-red-flag'
                  ? 'bg-red-100 text-red-900 border-red-200'
                  : 'bg-teal-50 text-teal-900 border-teal-200'
              }`}
            >
              {scenario.badge}
            </span>
            <h2 className="font-semibold text-[#0B1F3A] text-base">{scenario.title}</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{scenario.subtitle}</p>
            <p className="text-[11px] text-slate-500 italic">{scenario.fictionalNotice}</p>
          </div>
        ))}
      </div>

      {/* 7-Step Interactive Walkthrough */}
      <ol className="space-y-3" aria-label="7-step guided demonstration">
        {demoSteps.map((step, idx) => {
          const Icon = step.icon;
          const isDone = completedSteps.includes(step.num);
          return (
            <motion.li
              key={step.num}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.03 }}
              className="clinical-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-teal-300 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${step.accent}`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-700" aria-hidden="true" />
                  ) : (
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Step {step.num}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {step.category}
                    </span>
                  </div>
                  <h3 className="font-semibold text-[#0B1F3A] text-base mt-0.5">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={step.action}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold shrink-0 transition-colors cursor-pointer ${
                  step.num === 4
                    ? 'bg-red-700 hover:bg-red-800 text-white'
                    : 'bg-[#0B1F3A] hover:bg-[#132D52] text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {step.cta}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
