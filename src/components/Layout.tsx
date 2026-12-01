import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Activity, Menu, PhoneCall, RotateCcw, X } from 'lucide-react';
import { useAssessment } from '../context/AssessmentContext';
import { COUNTRIES, getCountryConfig } from '../data/countries';

const PRIMARY_NAV = [
  { to: '/assessment', label: 'Assessment' },
  { to: '/library', label: 'Health Library' },
  { to: '/navigation', label: 'Care Navigation' },
  { to: '/consultation', label: 'Consultation' },
  { to: '/privacy-safety', label: 'Safety & Privacy' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { assessment, updateAssessment, resetSession, hasActiveData } = useAssessment();
  const navigate = useNavigate();
  const country = getCountryConfig(assessment.countryCode);

  const handleReset = () => {
    resetSession();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FA] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-md focus:text-sm focus:font-semibold no-print"
      >
        Skip to main content
      </a>

      {/* Concise Top Emergency & Scope Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs border-b border-slate-800 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PhoneCall className="w-3.5 h-3.5 text-teal-400 shrink-0" aria-hidden="true" />
            <span>
              Informational prototype — <strong>not a medical diagnosis</strong>. Emergency in{' '}
              <strong>{country.name}</strong>:{' '}
              <strong className="text-white tabular-nums">{country.primaryEmergency.number}</strong>
              {country.code === 'IN' && (
                <>
                  {' '}
                  (ERSS) or <strong className="text-white tabular-nums">102</strong> (Ambulance)
                </>
              )}
              .
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="global-country-select" className="text-slate-400 sr-only sm:not-sr-only">
              Country:
            </label>
            <select
              id="global-country-select"
              aria-label="Select country for emergency numbers"
              value={assessment.countryCode}
              onChange={(e) => updateAssessment({ countryCode: e.target.value })}
              className="bg-slate-800 text-white border border-slate-700 rounded px-2 py-0.5 text-xs focus:border-teal-400"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.primaryEmergency.number})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-slate-900 hover:opacity-90 transition-opacity"
          >
            <div className="w-8 h-8 rounded-md bg-teal-700 flex items-center justify-center text-white">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="font-semibold text-base tracking-tight">MediSense AI</span>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-900'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/demo"
              className={({ isActive }) =>
                `ml-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'text-slate-700 border-slate-300 hover:bg-slate-50'
                }`
              }
            >
              Demo
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {hasActiveData && (
              <button
                type="button"
                onClick={handleReset}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                title="Clear current session data"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
            <Link
              to="/questionnaire"
              className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
            >
              Start Assessment
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="lg:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {PRIMARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/demo"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-md text-sm font-medium ${
                  isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Guided Synthetic Demo
            </NavLink>
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <Link
                to="/questionnaire"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-4 py-2 rounded-md bg-teal-700 text-white text-sm font-semibold"
              >
                Start Assessment
              </Link>
              {hasActiveData && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-slate-100 text-slate-700 text-sm font-medium"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Restrained Clinical Footer */}
      <footer className="bg-white border-t border-slate-200 mt-16 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <div className="font-semibold text-slate-800">MediSense AI — Health Assessment Prototype</div>
            <p>
              Educational symptom structuring and consultation preparation. Not a diagnostic device
              or emergency response service. Health library powered by NIH MedlinePlus.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link to="/explainer" className="hover:text-slate-900">
              AI Explainer
            </Link>
            <Link to="/demo" className="hover:text-slate-900">
              Guided Demo
            </Link>
            <Link to="/privacy-safety" className="hover:text-slate-900">
              Safety & Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
