import { lazy, Suspense } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AssessmentProvider } from './context/AssessmentContext';
import { LandingPage } from './pages/LandingPage';

const HealthAssessmentPage = lazy(() =>
  import('./pages/HealthAssessmentPage').then((m) => ({ default: m.HealthAssessmentPage }))
);
const SymptomQuestionnairePage = lazy(() =>
  import('./pages/SymptomQuestionnairePage').then((m) => ({ default: m.SymptomQuestionnairePage }))
);
const AssessmentResultsPage = lazy(() =>
  import('./pages/AssessmentResultsPage').then((m) => ({ default: m.AssessmentResultsPage }))
);
const AiExplainerPage = lazy(() =>
  import('./pages/AiExplainerPage').then((m) => ({ default: m.AiExplainerPage }))
);
const HealthLibraryPage = lazy(() =>
  import('./pages/HealthLibraryPage').then((m) => ({ default: m.HealthLibraryPage }))
);
const HealthcareNavigationPage = lazy(() =>
  import('./pages/HealthcareNavigationPage').then((m) => ({ default: m.HealthcareNavigationPage }))
);
const ConsultationPrepPage = lazy(() =>
  import('./pages/ConsultationPrepPage').then((m) => ({ default: m.ConsultationPrepPage }))
);
const PrivacySafetyPage = lazy(() =>
  import('./pages/PrivacySafetyPage').then((m) => ({ default: m.PrivacySafetyPage }))
);
const GuidedDemoPage = lazy(() =>
  import('./pages/GuidedDemoPage').then((m) => ({ default: m.GuidedDemoPage }))
);

function RouteFallback() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-slate-500" role="status">
      Loading page...
    </div>
  );
}

export function AppRoutes() {
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/assessment" element={<HealthAssessmentPage />} />
          <Route path="/questionnaire" element={<SymptomQuestionnairePage />} />
          <Route path="/results" element={<AssessmentResultsPage />} />
          <Route path="/explainer" element={<AiExplainerPage />} />
          <Route path="/library" element={<HealthLibraryPage />} />
          <Route path="/navigation" element={<HealthcareNavigationPage />} />
          <Route path="/consultation" element={<ConsultationPrepPage />} />
          <Route path="/privacy-safety" element={<PrivacySafetyPage />} />
          <Route path="/demo" element={<GuidedDemoPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export function App() {
  const Router = import.meta.env.VITE_HASH_ROUTER === 'true' ? HashRouter : BrowserRouter;
  return (
    <Router>
      <AssessmentProvider>
        <AppRoutes />
      </AssessmentProvider>
    </Router>
  );
}

export default App;
