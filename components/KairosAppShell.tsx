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
      className="px-4 ios-page-safe-pt pb-[var(--k-content-pb)] space-y-3.5 animate-pulse"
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
    <div
      className="pb-[var(--k-content-pb)] animate-pulse"
      aria-busy="true"
      aria-label="Cargando entrenamiento"
    >
      <div className="border-b border-stoneborder bg-background px-4 ios-header-safe-pt pb-2.5">
        <div className="flex items-center justify-between">
          <div className="h-5 w-24 rounded-lg bg-elevated" />
          <div className="flex items-center gap-1.5">
            <div className="h-8 w-8 rounded-xl bg-elevated" />
            <div className="h-8 w-8 rounded-xl bg-elevated" />
            <div className="h-8 w-20 rounded-xl bg-elevated" />
          </div>
        </div>
      </div>
      <div className="px-4 pt-3.5 space-y-3.5">
        <div className="h-32 w-full rounded-2xl border border-stoneborder bg-surface" />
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

  const { snapshot, isDrawerExpanded } = useTimerEngine();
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

  // Reset scroll to top instantaneously on tab change (overrides html scroll-behavior: smooth)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const resetScroll = () => {
      const htmlEl = document.documentElement;
      const prevBehavior = htmlEl.style.scrollBehavior;
      htmlEl.style.scrollBehavior = 'auto';
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      htmlEl.scrollTop = 0;
      document.body.scrollTop = 0;
      htmlEl.style.scrollBehavior = prevBehavior;
    };
    resetScroll();
    const raf = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab]);

  const timerHudVisible =
    activeTab !== 'timer' &&
    (snapshot.isActive || isDrawerExpanded || Boolean(snapshot.lastAutoSavedNotice));
  const reminderBannerVisible = sessionReminderBannerOpen && !sessionAutoSavedNotice;
  const hasFloatingHud = deviceConnected || timerHudVisible || reminderBannerVisible;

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
    <div className="min-h-[100dvh] w-full overflow-x-clip bg-background flex justify-center">
      {/* Fluid Mobile Chassis (100% width on all phones incl. iPhone 17 Pro Max 440px; centered frame on md+) */}
      <div className="relative flex min-h-[100dvh] w-full md:max-w-[460px] flex-col bg-background text-brand overflow-x-clip md:border-x md:border-stoneborder md:kairos-chassis-shadow">
        {/* Frosted Top Safe-Area Shield (0px on browser/Android; exact Dynamic Island height on iOS PWA) */}
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-40 mx-auto w-full md:max-w-[460px] h-[var(--k-safe-top)] bg-background/95 backdrop-blur-md pointer-events-none"
        />

        <AppUpdateBanner />
        {!hydrated ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 gothic-sanctuary-bg px-6">
            <span className="text-xs text-gothic">❖</span>
            <div className="flex items-center gap-1.5">
              <span className="font-gothic text-lg tracking-[0.25em] text-brand/85">
                KAIROS
              </span>
              <GabiHeaderCompanion active={isGabi} />
            </div>
          </div>
        ) : !isAuthenticated ? (
          <div className="k-view-enter flex flex-1 flex-col min-w-0">
            <AuthAndOnboardingView />
          </div>
        ) : (
          <>
            <main className="flex-1 gothic-sanctuary-bg min-w-0">
              <div key={activeTab} className="k-view-enter min-w-0">
                {activeTab === 'workout' && <WorkoutStudio />}
                {activeTab === 'timer' && <TimerProView />}
                {activeTab === 'analytics' && <AnalyticsView />}
                {activeTab === 'history' && <HistoryView />}
              </div>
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

            <GabiCornerPeek active={isGabi && !hasFloatingHud} tab={activeTab} />

            {/* Adaptive Bottom Navigation (54px + exact safe-area-bottom, >=44px hit target) */}
            <nav
              aria-label="Navegación principal"
              className="fixed bottom-0 inset-x-0 z-40 mx-auto w-full md:max-w-[460px] border-t border-stoneborder bg-background/95 backdrop-blur-xl ios-bottom-safe-pb"
            >
              <div className="grid grid-cols-4 h-[var(--k-nav-h)] px-1.5">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`k-press relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors duration-200 ease-kairos ${
                        isActive ? 'text-brand' : 'text-brand-subtle hover:text-brand-muted'
                      }`}
                    >
                      {isActive &&
                        (isGabi ? (
                          <GabiNavAccent active={true} />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="k-nav-pill-enter absolute top-0 h-[2px] w-7 rounded-full bg-gothic"
                          />
                        ))}
                      <div className="relative">
                        <Icon
                          className={`h-[18px] w-[18px] transition-transform duration-200 ease-kairos ${
                            isActive ? 'scale-105 stroke-[2.1] text-gothic' : 'scale-100 stroke-[1.6]'
                          }`}
                        />
                        {tab.dot && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full bg-gothic ring-2 ring-background"
                          />
                        )}
                      </div>
                      <span
                        className={`text-[10.5px] leading-none tracking-wide ${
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
