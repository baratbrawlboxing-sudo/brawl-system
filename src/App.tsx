/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { ErrorBoundary } from './components/ui/Primitives.tsx';
import { AuthGate } from './components/layout/AuthGate.tsx';
import { PublicHomePage } from './components/layout/PublicHomePage.tsx';
import { AppShell } from './components/layout/AppShell.tsx';
import { DashboardView } from './components/modules/DashboardView.tsx';
import { EventsView } from './components/modules/EventsView.tsx';
import { ParticipantsView } from './components/modules/ParticipantsView.tsx';
import { FightCardView } from './components/modules/FightCardView.tsx';
import { RundownView } from './components/modules/RundownView.tsx';
import { CommitteeView } from './components/modules/CommitteeView.tsx';
import { DocumentsView } from './components/modules/DocumentsView.tsx';
import { LegalView } from './components/modules/LegalView.tsx';
import { MeetingsView } from './components/modules/MeetingsView.tsx';
import { EquipmentView } from './components/modules/EquipmentView.tsx';
import { MedicalView } from './components/modules/MedicalView.tsx';
import { ResultsView } from './components/modules/ResultsView.tsx';
import { SponsorshipView } from './components/modules/SponsorshipView.tsx';
import { FinanceView } from './components/modules/FinanceView.tsx';
import { DocumentationView } from './components/modules/DocumentationView.tsx';
import { FinalReportView } from './components/modules/FinalReportView.tsx';
import { UsersView } from './components/modules/UsersView.tsx';
import { SettingsView } from './components/modules/SettingsView.tsx';

const MainRouter: React.FC = () => {
  const { authReady, fbUser, activeModule } = useApp();
  const [showLogin, setShowLogin] = useState(() => window.location.hash === '#login');

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-canvas)] text-[var(--text-secondary)] text-sm font-medium">
        Loading BRAWL Event Management System...
      </div>
    );
  }

  if (!fbUser) {
    if (showLogin) {
      return (
        <AuthGate
          onBackHome={() => {
            setShowLogin(false);
            if (window.location.hash === '#login') {
              window.history.replaceState(null, '', window.location.pathname);
            }
            window.scrollTo({ top: 0 });
          }}
        />
      );
    }
    return (
      <PublicHomePage
        onOpenLogin={() => {
          setShowLogin(true);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard': return <DashboardView />;
      case 'events': return <EventsView />;
      case 'participants': return <ParticipantsView />;
      case 'fight-card': return <FightCardView />;
      case 'rundown': return <RundownView />;
      case 'committee': return <CommitteeView />;
      case 'documents': return <DocumentsView />;
      case 'legal': return <LegalView />;
      case 'meetings': return <MeetingsView />;
      case 'equipment': return <EquipmentView />;
      case 'medical': return <MedicalView />;
      case 'results': return <ResultsView />;
      case 'sponsorship': return <SponsorshipView />;
      case 'finance': return <FinanceView />;
      case 'documentation': return <DocumentationView />;
      case 'final-report': return <FinalReportView />;
      case 'users': return <UsersView />;
      case 'settings': return <SettingsView />;
      default: return <DashboardView />;
    }
  };

  return <AppShell>{renderModule()}</AppShell>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
