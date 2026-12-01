import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ExternalLink,
  Loader2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { fetchMedlinePlusTopics } from '../services/api';
import type { MedlinePlusResponse } from '../types/assessment';

const SUGGESTED_TOPICS = [
  'Hypertension',
  'Fever',
  'Asthma',
  'Diabetes',
  'Migraine',
  'Dehydration',
];

export function HealthLibraryPage() {
  const location = useLocation();
  const routeState = location.state as { demoTopic?: string } | null;
  const [term, setTerm] = useState(routeState?.demoTopic ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<MedlinePlusResponse | null>(null);

  const handleSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (trimmed.length < 2) {
      setError('Please enter at least 2 characters to search MedlinePlus.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const response = await fetchMedlinePlusTopics(trimmed);
      setData(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the MedlinePlus service right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeState?.demoTopic) {
      void handleSearch(routeState.demoTopic);
    }
    // Run once when arriving from Guided Demo with router state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Trusted Health Knowledge Engine
        </p>
        <h1 className="text-3xl font-bold text-[#0B1F3A] mt-1">
          Health Information Library
        </h1>
        <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl">
          Search official health topics powered by the{' '}
          <strong>U.S. National Library of Medicine (NIH) MedlinePlus Web Service</strong>.
          Educational library articles are independent of your symptom assessment.
        </p>
      </div>

      {/* Search Card */}
      <div className="clinical-card p-6 space-y-4">
        <p className="text-xs text-slate-500">
          Privacy note: Search general health topic keywords only (queries are sent to NIH
          MedlinePlus). Do not enter your name or personal medical details.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearch(term);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search MedlinePlus health topics"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search trusted health topics (e.g. asthma, blood pressure, fever)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132D52] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="w-4 h-4" aria-hidden="true" />
            )}
            Search MedlinePlus
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Common topics:</span>
          {SUGGESTED_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setTerm(topic);
                void handleSearch(topic);
              }}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 transition-colors cursor-pointer"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-semibold">Search Notice</div>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Loading State with Skeleton Cards */}
      {loading && (
        <div className="space-y-3" aria-live="polite" aria-busy="true">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-800">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Querying official NIH MedlinePlus Web Service...
          </div>
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="clinical-card p-5 space-y-2.5 animate-pulse">
              <div className="h-4 w-48 bg-slate-200 rounded" />
              <div className="h-3 w-full bg-slate-100 rounded" />
              <div className="h-3 w-5/6 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Fallback State (API unreachable) */}
      {!loading && data?.fallback && (
        <div className="clinical-card p-6 border-amber-200 bg-amber-50/50 space-y-3">
          <h2 className="text-base font-semibold text-[#0B1F3A]">
            Live MedlinePlus Service Temporarily Unavailable
          </h2>
          <p className="text-sm text-slate-700">{data.message}</p>
          <a
            href="https://medlineplus.gov/healthtopics.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Visit MedlinePlus.gov directly
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      )}

      {/* Empty Results */}
      {!loading && data && !data.fallback && data.results.length === 0 && (
        <div className="clinical-card p-8 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#0B1F3A]">
            No MedlinePlus topics matched &ldquo;{data.query}&rdquo;
          </h2>
          <p className="text-sm text-slate-600">
            Try a broader medical or everyday health term (for example: &ldquo;headache&rdquo;,
            &ldquo;fever&rdquo;, or &ldquo;nutrition&rdquo;).
          </p>
        </div>
      )}

      {/* Results List */}
      {!loading && data && data.results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
              <ShieldCheck className="w-4 h-4 text-teal-700" aria-hidden="true" />
              Source: {data.source}
            </span>
            <span>
              Showing {data.results.length} of {data.total} official topic matches for &ldquo;
              {data.query}&rdquo;
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {data.results.map((item) => (
              <article key={item.url} className="clinical-card p-5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold text-[#0B1F3A]">{item.title}</h2>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 shrink-0"
                  >
                    Read on MedlinePlus
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                {item.snippet && (
                  <p className="text-sm text-slate-700 leading-relaxed">{item.snippet}</p>
                )}
                <div className="text-xs text-slate-500 pt-1">
                  Attribution: {item.organization} • Verified NIH MedlinePlus reference
                </div>
              </article>
            ))}
          </div>

          <p className="text-xs text-slate-500">{data.attribution}</p>
        </div>
      )}
    </div>
  );
}
