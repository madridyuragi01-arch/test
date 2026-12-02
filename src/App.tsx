/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { AdminPanel } from './components/AdminPanel';
import { LandingPage } from './components/LandingPage';
import { WorkspaceApp } from './components/WorkspaceApp';
import type { ComputedSubscriptionState } from './shared/billing';
import type { PublicCenterProfile } from './shared/types';

type AppView = 'landing' | 'workspace' | 'admin';

interface CenterSession {
  token: string;
  center: PublicCenterProfile;
  subscription: ComputedSubscriptionState;
}

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [centerSession, setCenterSession] = useState<CenterSession | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('chooser');

  const handleOpenAuth = (mode: AuthModalMode) => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleAuthenticated = (data: CenterSession) => {
    setCenterSession(data);
    setAuthModalOpen(false);
    setView('workspace');
  };

  const handleUpdateCenterAuth = (
    center: PublicCenterProfile,
    subscription: ComputedSubscriptionState,
  ) => {
    setCenterSession((prev) => (prev ? { ...prev, center, subscription } : null));
  };

  const handleLogoutCenter = () => {
    setCenterSession(null);
    setView('landing');
  };

  if (view === 'admin') {
    return (
      <AdminPanel
        adminToken={adminToken}
        onSetAdminToken={setAdminToken}
        onBackToLanding={() => setView('landing')}
      />
    );
  }

  if (view === 'workspace' && centerSession) {
    return (
      <WorkspaceApp
        token={centerSession.token}
        center={centerSession.center}
        subscription={centerSession.subscription}
        onUpdateAuth={handleUpdateCenterAuth}
        onLogout={handleLogoutCenter}
      />
    );
  }

  return (
    <>
      <LandingPage
        onOpenAuth={handleOpenAuth}
        onOpenAdmin={() => setView('admin')}
      />
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onOpenAdmin={() => {
          setAuthModalOpen(false);
          setView('admin');
        }}
      />
    </>
  );
}
