/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LifeSyncProvider, useLifeSync } from './context/LifeSyncContext';
import { AgentNetworkPage } from './pages/AgentNetworkPage';
import { AssistantPage } from './pages/AssistantPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { EducationWorkspacePage, StudyPlannerPage } from './pages/EducationPages';
import { BudgetsGoalsPage, FinanceHubPage, TransactionsPage } from './pages/FinancePages';
import { LandingPage } from './pages/LandingPage';
import { IslamicLifestylePage, WellnessPage } from './pages/LifestylePages';
import { OnboardingPage } from './pages/OnboardingPage';
import { PipelinePage } from './pages/PipelinePage';
import { CalendarPage, HabitsPage, TasksProductivityPage } from './pages/ProductivityPages';
import { AnalyticsReportsPage, NotificationsPage, SettingsPage, UserProfilePage } from './pages/SystemPages';
import { DocumentVaultPage, FamilyWorkspacePage } from './pages/VaultFamilyPages';

const RouteViewport: React.FC = () => {
  const { route, loadingData } = useLifeSync();

  if (route === 'landing') return <LandingPage />;
  if (route === 'auth') return <AuthPage />;
  if (route === 'onboarding') return <OnboardingPage />;

  const renderWorkspace = () => {
    if (loadingData) {
      return (
        <div className="space-y-4">
          <div className="h-10 w-64 rounded-lg bg-[#e8e8e8] dark:bg-[#1b1b1b] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-[#e8e8e8] dark:bg-[#1b1b1b] animate-pulse" />
            ))}
          </div>
        </div>
      );
    }

    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'assistant':
        return <AssistantPage />;
      case 'finance':
        return <FinanceHubPage />;
      case 'transactions':
        return <TransactionsPage />;
      case 'budgets':
        return <BudgetsGoalsPage />;
      case 'education':
        return <EducationWorkspacePage />;
      case 'study-planner':
        return <StudyPlannerPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'tasks':
        return <TasksProductivityPage />;
      case 'habits':
        return <HabitsPage />;
      case 'islamic':
        return <IslamicLifestylePage />;
      case 'wellness':
        return <WellnessPage />;
      case 'vault':
        return <DocumentVaultPage />;
      case 'family':
        return <FamilyWorkspacePage />;
      case 'agents':
        return <AgentNetworkPage />;
      case 'pipeline':
        return <PipelinePage />;
      case 'analytics':
        return <AnalyticsReportsPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'profile':
        return <UserProfilePage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={route}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderWorkspace()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LifeSyncProvider>
        <RouteViewport />
      </LifeSyncProvider>
    </ErrorBoundary>
  );
}
