'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  TimerEngineProvider,
  FloatingWorkoutTimerHUD,
  useTimerEngine,
} from '@/components/TimerEngine';
import { KairosProvider, useKairos } from '@/lib/kairosContext';
import {
  HeartRateTelemetryProvider,
  FloatingHeartRateHUD,
  useHeartRateTelemetry,
} from '@/components/HeartRateMonitorWidget';
import { AppUpdateBanner } from '@/components/AppUpdateManager';
import {
  GabiCornerPeek,
  GabiHeaderCompanion,
  GabiNavAccent,
} from '@/components/gabi/GabiMascotDecoration';
import { shouldActivateGabiTheme } from '@/components/gabi/gabiThemeHelper';
import { AppTab } from '@/types/kairos';
import { Activity, CalendarClock, Dumbbell, Timer } from 'lucide-react';

function ViewSkeleton() {
  return (
    <div
      className="px-5 pt-6 pb-28 space-y-4 animate-pulse"
      aria-busy="true"
      aria-label="Cargando vista"
    >
      <div className="h-7 w-36 rounded-xl bg-elevated" />
      <div className="h-28 w-full rounded-2xl border border-stoneborder bg-surface" />
      <div className="h-44 w-full rounded-2xl border border-stoneborder bg-surface" />
      <div className="h-24 w-full rounded-2xl border border-stoneborder bg-surface" />
    </div>
  );
}

function WorkoutSkeleton() {
  return (
    <div className="pb-36 animate-pulse" aria-busy="true" aria-label="Cargando entrenamiento">
      <div className="border-b border-stoneborder bg-background px-5 ios-header-safe-pt pb-3">
        <div className="flex items-center justify-between">
          <div className="h-5 w-24 rounded-lg bg-elevated" />
          <div className="flex items-center gap-1.5">
            <div className="h-8 w-8 rounded-xl bg-elevated" />
            <div className="h-8 w-8 rounded-xl bg-elevated" />
            <div className="h-8 w-20 rounded-xl bg-elevated" />
          </div>
        </div>
      </div>
      <div className="px-5 pt-4 space-y-4">
        <div className="h-36 w-full rounded-2xl border border-stoneborder bg-surface" />
        <div className="h-24 w-full rounded-2xl border border-stoneborder bg-surface" />
        <div className="h-40 w-full rounded-2xl border border-stoneborder bg-surface" />
      </div>
    </div>
  );
}

const AuthAndOnboardingView = dynamic(
  () =>
    import('@/components/AuthAndOnboardingView').then((m) => m.AuthAndOnboardingView),
  { ssr: false, loading: () => <ViewSkeleton /> }
);

const WorkoutStudio = dynamic(
  () => import('@/components/WorkoutStudio').then((m) => m.WorkoutStudio),
  { ssr: false, loading: () => <WorkoutSkeleton /> }
);

const TimerProView = dynamic(
  () => import('@/components/TimerProView').then((m) => m.TimerProView),
  { ssr: false, loading: () => <ViewSkeleton /> }
);

const AnalyticsView = dynamic(
  () => import('@/components/AnalyticsView').then((m) => m.AnalyticsView),
  { ssr: false, loading: () => <ViewSkeleton /> }
);

const HistoryView = dynamic(
  () => import('@/components/HistoryView').then((m) => m.HistoryView),
  { ssr: false, loading: () => <ViewSkeleton /> }
);

const RoutineModalsHost = dynamic(
  () =>
    import('@/components/RoutineBuilderAndRationale').then((m) => m.RoutineModalsHost),
  { ssr: false }
);

const ImpactReportModal = dynamic(
  () => import('@/components/ImpactReportModal').then((m) => m.ImpactReportModal),
  { ssr: false }
);

const SessionNotificationBanners = dynamic(
  () =>
    import('@/components/SessionNotificationBanners').then(
      (m) => m.SessionNotificationBanners
    ),
  { ssr: false }
);

const FloatingAiCoachButton = dynamic(
  () =>
    import('@/components/FloatingAiCoachButton').then((m) => m.FloatingAiCoachButton),
  { ssr: false }
);

function KairosInnerWorkspace() {
  const {
    hydrated,
    user,
    profile,
    routine,
    saveUserRoutine,
    openRoutineModal,
    setOpenRoutineModal,
    openRationaleModal,
    setOpenRationaleModal,
    activeTab,
    setActiveTab,
    latestImpactReport,
    dismissImpactReport,
    sessionReminderBannerOpen,
    sessionAutoSavedNotice,
  } = useKairos();

  const { snapshot } = useTimerEngine();
  const { deviceConnected } = useHeartRateTelemetry();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isGabi = useMemo(() => {
    if (!mounted) return false;
    return shouldActivateGabiTheme(user);
  }, [mounted, user]);

  // Apply user theme attribute and browser/PWA theme-color dynamically (SSR-safe)
  useEffect(() => {
    if (!mounted || typeof document === 'undefined') return;
    const theme = isGabi ? 'gabi' : 'default';
    document.documentElement.dataset.userTheme = theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isGabi ? '#FCF8FA' : '#0B0A0E');
    }
  }, [isGabi, mounted]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.userTheme = 'default';
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content', '#0B0A0E');
        }
      }
    };
  }, []);

  // Reset scroll to top on tab change so header is never cut off
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [activeTab]);

  const tabs: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    dot?: boolean;
  }[] = [
    { id: 'workout', label: 'Entrenar', icon: Dumbbell },
    { id: 'timer', label: 'Timer', icon: Timer, dot: snapshot.isActive || deviceConnected },
    { id: 'analytics', label: 'Análisis', icon: Activity },
    { id: 'history', label: 'Historial', icon: CalendarClock },
  ];

  const isAuthenticated = Boolean(user && user.onboardingCompleted);

  return (
    <div className="min-h-[100dvh] w-full bg-background flex justify-center">
      {/* Centered iPhone Chassis */}
      <div className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col bg-background text-brand sm:border-x sm:border-stoneborder sm:kairos-chassis-shadow">
        {/* Solid Top Safe-Area Shield for iOS Status Bar & Dynamic Island */}
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-40 mx-auto max-w-[430px] h-[env(safe-area-inset-top,48px)] bg-background pointer-events-none"
        />

        <AppUpdateBanner />
        {!hydrated ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 gothic-sanctuary-bg">
            <span className="text-xs text-gothic">❖</span>
            <div className="flex items-center gap-1.5">
              <span className="font-gothic text-lg tracking-[0.25em] text-brand/85">
                KAIROS
              </span>
              <GabiHeaderCompanion active={isGabi} />
            </div>
          </div>
        ) : !isAuthenticated ? (
          <>
            {isGabi && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none flex items-center justify-center gap-3 px-8 pt-[calc(env(safe-area-inset-top,16px)+0.85rem)] -mb-5"
              >
                <span className="gothic-divider flex-1 max-w-[72px]" />
                <GabiHeaderCompanion active={isGabi} />
                <span className="gothic-divider flex-1 max-w-[72px]" />
              </div>
            )}
            <AuthAndOnboardingView />
          </>
        ) : (
          <>
            {isGabi && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none flex items-center justify-center gap-3 bg-background px-6 pt-[calc(env(safe-area-inset-top,8px)+0.35rem)] pb-1"
              >
                <span className="gothic-divider flex-1" />
                <div className="inline-flex scale-[0.86] origin-center">
                  <GabiHeaderCompanion active={isGabi} />
                </div>
                <span className="gothic-divider flex-1" />
              </div>
            )}

            <main className="flex-1 gothic-sanctuary-bg">
              {activeTab === 'workout' && <WorkoutStudio />}
              {activeTab === 'timer' && <TimerProView />}
              {activeTab === 'analytics' && <AnalyticsView />}
              {activeTab === 'history' && <HistoryView />}
            </main>

            <FloatingHeartRateHUD />
            {activeTab !== 'timer' && <FloatingWorkoutTimerHUD />}
            <FloatingAiCoachButton />

            {(sessionReminderBannerOpen || sessionAutoSavedNotice !== null) && (
              <SessionNotificationBanners />
            )}

            {latestImpactReport && (
              <ImpactReportModal
                report={latestImpactReport}
                onClose={dismissImpactReport}
                onGoToAnalytics={() => setActiveTab('analytics')}
              />
            )}

            {(openRoutineModal || openRationaleModal) && (
              <RoutineModalsHost
                isRoutineOpen={openRoutineModal}
                onCloseRoutine={() => setOpenRoutineModal(false)}
                isRationaleOpen={openRationaleModal}
                onCloseRationale={() => setOpenRationaleModal(false)}
                routine={routine}
                profile={profile}
                onSaveRoutine={(r) => saveUserRoutine(r, false)}
              />
            )}

            <GabiCornerPeek active={isGabi} tab={activeTab} />

            {/* Bottom Navigation (4 spacious tabs, >= 48px touch target) */}
            <nav
              aria-label="Navegación principal"
              className="fixed bottom-0 inset-x-0 z-40 mx-auto max-w-[430px] border-t border-stoneborder bg-background/95 backdrop-blur-xl ios-bottom-safe-pb"
            >
              <div className="grid grid-cols-4 px-2 py-1.5">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 py-1.5 transition-colors active:scale-95 ${
                        isActive ? 'text-brand' : 'text-brand-subtle hover:text-brand-muted'
                      }`}
                    >
                      {isActive &&
                        (isGabi ? (
                          <GabiNavAccent active={true} />
                        ) : (
                          <span className="absolute -top-1.5 h-[2px] w-6 rounded-full bg-gothic" />
                        ))}
                      <div className="relative">
                        <Icon
                          className={`h-[18px] w-[18px] ${
                            isActive ? 'stroke-[2] text-gothic' : 'stroke-[1.6]'
                          }`}
                        />
                        {tab.dot && (
                          <span className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full bg-gothic" />
                        )}
                      </div>
                      <span
                        className={`text-[10.5px] tracking-wide ${
                          isActive ? 'font-semibold text-brand' : 'font-normal'
                        }`}
                      >
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}

export function KairosAppShell() {
  return (
    <TimerEngineProvider>
      <KairosProvider>
        <HeartRateTelemetryProvider>
          <KairosInnerWorkspace />
        </HeartRateTelemetryProvider>
      </KairosProvider>
    </TimerEngineProvider>
  );
}
