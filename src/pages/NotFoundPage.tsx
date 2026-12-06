import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
      <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
        <Compass className="w-6 h-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-800">404 — Page Not Found</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          We couldn&rsquo;t find that page
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          The page you requested does not exist or may have moved. Return to the home page, start a
          symptom assessment, or search for nearby healthcare facilities.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Home
        </Link>
        <Link
          to="/questionnaire"
          className="inline-flex items-center px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold"
        >
          Start Assessment
        </Link>
        <Link
          to="/navigation"
          className="inline-flex items-center px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold"
        >
          Find Nearby Care
        </Link>
      </div>
    </div>
  );
}
