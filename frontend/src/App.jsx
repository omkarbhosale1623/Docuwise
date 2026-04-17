import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';

import Navbar      from './components/Layout/Navbar';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import AnalysePage from './pages/AnalysePage';
import PricingPage from './pages/PricingPage';
import ApiPage     from './pages/ApiPage';
import SettingsPage from './pages/SettingsPage';
import InfoPage from './pages/InfoPage';

// Guard: redirects to landing if not authenticated
const PrivateRoute = ({ children }) => {
  const token = useAuthStore(s => s.token);
  return token ? children : <Navigate to="/" replace />;
};

export default function App() {
  const { token, fetchMe } = useAuthStore();

  // Re-hydrate user on refresh if token exists
  useEffect(() => {
    if (token) fetchMe();
  }, []);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"          element={<LandingPage />} />
        <Route path="/pricing"   element={<PricingPage />} />
        <Route path="/api-docs"  element={<ApiPage />} />
        <Route path="/info/:slug" element={<InfoPage />} />
        <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/analyse"   element={<PrivateRoute><AnalysePage /></PrivateRoute>} />
        <Route path="/analyse/:analysisId" element={<PrivateRoute><AnalysePage /></PrivateRoute>} />
        <Route path="/settings"  element={<PrivateRoute><SettingsPage /></PrivateRoute>} />
        <Route path="*"          element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
