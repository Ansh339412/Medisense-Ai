import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Lock,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { fetchApiHealth, requestAiExplanation } from '../services/api';
import type { AiExplainerResponse } from '../types/assessment';

const SYNTHETIC_EXAMPLES = [
  'How does blood pressure work and what do systolic and diastolic numbers mean?',
  'Why do clinicians ask about hydration and duration when someone has a fever?',
  'How is urgent care different from an emergency department?',
  'How can I prepare structured notes for a primary care doctor consultation?',
];

export function AiExplainerPage() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AiExplainerResponse | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetchApiHealth()
      .then((data) => {
        if (active) setAiConfigured(data.aiKeyConfigured ?? data.aiConfigured);
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitQuestion = async (textToAsk: string) => {
    const trimmed = textToAsk.trim();
    if (trimmed.length < 5) {
      setError('Please enter an educational question of at least 5 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const response = await requestAiExplanation(trimmed);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI explainer service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            General Health Education Assistant
          </p>
          <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">Health Education Explainer</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
            Ask general health literacy questions in plain language. This assistant is strictly
            separate from your symptom assessment and never diagnoses or prescribes.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
            aiConfigured
              ? 'bg-teal-50 text-teal-800 border-teal-200'
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          {aiConfigured === null
            ? 'Checking configuration...'
            : aiConfigured
              ? 'AI Key Configured (Availability Verified Per Request)'
              : 'Curated Educational Fallback Mode (No AI Key)'}
        </div>
      </div>

      {/* Critical Privacy Boundary Banner */}
      <div className="bg-[#0B1F3A] text-slate-100 rounded-xl p-5 flex items-start gap-3.5">
        <Lock className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs sm:text-sm space-y-1">
          <div className="font-semibold text-white">
            Privacy Notice — General Health Education Questions Only
          </div>
          <p className="text-slate-300 leading-relaxed">
            Do <strong>not</strong> enter personal symptoms, names, ages, medical records, email
            addresses, or phone numbers here. Your Symptom Assessment remains strictly in local
            browser memory and is never sent to external AI services.
          </p>
        </div>
      </div>

      {/* Synthetic Demonstration Prompts */}
      <div className="clinical-card p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#0B1F3A]">
          Common Health Education Questions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SYNTHETIC_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuestion(example);
                void submitQuestion(example);
              }}
              className="text-left p-3 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 text-xs sm:text-sm text-slate-700 transition-colors cursor-pointer"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      {/* Question Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
        className="clinical-card p-6 space-y-4"
      >
        <label htmlFor="ai-question-input" className="block text-sm font-medium text-slate-700">
          Ask a general health education question (max 400 characters)
        </label>
        <textarea
          id="ai-question-input"
          rows={3}
          maxLength={400}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Example: What is the difference between systolic and diastolic blood pressure?"
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
        />

        {error && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">{question.length}/400 characters</span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132D52] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Explaining...' : 'Get Educational Explanation'}
          </button>
        </div>
      </form>

      {/* Response Panel */}
      {result && (
        <div
          className={`rounded-xl border p-6 space-y-4 ${
            result.emergencyDetected
              ? 'bg-red-50 border-red-300'
              : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0B1F3A] flex items-center gap-2">
              {result.emergencyDetected ? (
                <ShieldAlert className="w-5 h-5 text-red-700" aria-hidden="true" />
              ) : (
                <Sparkles className="w-5 h-5 text-teal-700" aria-hidden="true" />
              )}
              {result.emergencyDetected
                ? 'Deterministic Emergency Safety Guidance'
                : result.mode === 'gemini'
                  ? 'Live Gemini Educational Response (Not Clinically Reviewed)'
                  : result.providerStatus === 'provider_unavailable_fallback'
                    ? 'Curated Educational Fallback (Live AI Provider Unavailable)'
                    : 'Curated Educational Overview (Offline Fallback)'}
            </h2>
            <span className="text-xs text-slate-500 uppercase tracking-wide font-medium">
              {result.mode}
            </span>
          </div>

          <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
            {result.answer}
          </p>

          {result.sources && result.sources.length > 0 && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">
                Official Health Information References:
              </div>
              <ul className="space-y-1">
                {result.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline"
                    >
                      {src.title} ({src.publisher})
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.suggestedFollowUps.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-600 mb-2">
                Related educational questions:
              </div>
              <div className="flex flex-wrap gap-2">
                {result.suggestedFollowUps.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setQuestion(f);
                      void submitQuestion(f);
                    }}
                    className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 cursor-pointer"
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
            {result.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}
