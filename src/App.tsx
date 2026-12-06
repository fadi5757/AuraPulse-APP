import { useCallback, useEffect, useState } from 'react';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { AuthModal } from './components/AuthModal';
import { HeaderNav } from './components/HeaderNav';
import { QuickLockOverlay } from './components/QuickLockOverlay';
import { SessionLogger } from './components/SessionLogger';
import { StaminaTrainer } from './components/StaminaTrainer';
import { createSampleSessions } from './data/positions';
import { AppTab, SessionRecord } from './types';
import {
  getActiveUserEmail,
  loadSessionsForUser,
  saveSessionsForUser,
  setActiveUserEmail,
} from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('log');
  const [activeEmail, setActiveEmail] = useState<string | null>(() => getActiveUserEmail());
  const [sessions, setSessions] = useState<SessionRecord[]>(() =>
    loadSessionsForUser(getActiveUserEmail())
  );

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isQuickLocked, setIsQuickLocked] = useState(false);

  // Sync sessions whenever active user changes
  useEffect(() => {
    setSessions(loadSessionsForUser(activeEmail));
  }, [activeEmail]);

  const updateVaultSessions = useCallback(
    (updater: (prev: SessionRecord[]) => SessionRecord[]) => {
      setSessions((prev) => {
        const next = updater(prev);
        saveSessionsForUser(activeEmail, next);
        return next;
      });
    },
    [activeEmail]
  );

  const handleSaveSession = useCallback(
    (newSession: SessionRecord) => {
      updateVaultSessions((prev) => [newSession, ...prev]);
    },
    [updateVaultSessions]
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      updateVaultSessions((prev) => prev.filter((s) => s.id !== id));
    },
    [updateVaultSessions]
  );

  const handleLoadSampleData = useCallback(() => {
    const samples = createSampleSessions();
    updateVaultSessions((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const freshSamples = samples.filter((s) => !existingIds.has(s.id));
      return freshSamples.length > 0 ? [...freshSamples, ...prev] : samples;
    });
  }, [updateVaultSessions]);

  const handleClearAllData = useCallback(() => {
    updateVaultSessions(() => []);
  }, [updateVaultSessions]);

  const handleAuthSuccess = useCallback((email: string) => {
    setActiveUserEmail(email);
    setActiveEmail(email);
  }, []);

  const handleLogout = useCallback(() => {
    setActiveUserEmail(null);
    setActiveEmail(null);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <HeaderNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeEmail={activeEmail}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onQuickLock={() => setIsQuickLocked(true)}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'log' && (
          <SessionLogger
            sessions={sessions}
            onSaveSession={handleSaveSession}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            sessions={sessions}
            onDeleteSession={handleDeleteSession}
            onLoadSampleData={handleLoadSampleData}
            onClearAllData={handleClearAllData}
            onGoToLogger={() => setActiveTab('log')}
          />
        )}

        {activeTab === 'trainer' && <StaminaTrainer sessions={sessions} />}
      </main>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <QuickLockOverlay
        isLocked={isQuickLocked}
        onUnlock={() => setIsQuickLocked(false)}
      />
    </div>
  );
}
