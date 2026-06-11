import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useSettingsStore } from './stores/settingsStore';
import { useProgressStore } from './stores/progressStore';
import Header from './components/layout/Header';
import HomePage from './components/pages/HomePage';
import LevelMapPage from './components/pages/LevelMapPage';
import GamePage from './components/pages/GamePage';
import TestGuidePage from './components/pages/TestGuidePage';
import TestPlayPage from './components/pages/TestPlayPage';
import TestReportPage from './components/pages/TestReportPage';
import FreeTrainPage from './components/pages/FreeTrainPage';
import AchievementsPage from './components/pages/AchievementsPage';

function AppRoutes() {
  const location = useLocation();

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/levels" element={<LevelMapPage />} />
      <Route path="/game/:levelId" element={<GamePage key={location.pathname} />} />
      <Route path="/test-guide" element={<TestGuidePage />} />
      <Route path="/test-play" element={<TestPlayPage />} />
      <Route path="/test-report" element={<TestReportPage />} />
      <Route path="/free-train" element={<FreeTrainPage />} />
      <Route path="/achievements" element={<AchievementsPage />} />
    </Routes>
  );
}

export default function App() {
  const theme = useSettingsStore((s) => s.theme);
  const initProgress = useProgressStore((s) => s.init);

  useEffect(() => {
    initProgress();
  }, [initProgress]);

  // Apply theme class to html
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <BrowserRouter>
      <div className={`min-h-screen font-sans ${theme === 'dark' ? 'bg-[#0B0E1A] text-white' : 'bg-[#F4F6FB] text-gray-900'}`}>
        <Header />
        <AppRoutes />
      </div>
    </BrowserRouter>
  );
}
