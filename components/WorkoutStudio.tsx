'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CardioDiscipline, TrainingMode, WorkoutExercise } from '@/types/kairos';
import { useKairos } from '@/lib/kairosContext';
import { useTimerEngine } from '@/components/TimerEngine';
import { useHeartRateTelemetry } from '@/components/HeartRateMonitorWidget';
import { PolymorphicExerciseCard } from '@/components/PolymorphicExerciseCard';
import { SoundSettingsButton } from '@/components/AudioMixerPanel';
import { AppUpdateButton } from '@/components/AppUpdateManager';
import { GabiHeaderCompanion } from '@/components/gabi/GabiMascotDecoration';
import { shouldActivateGabiTheme } from '@/components/gabi/gabiThemeHelper';
import type { CalibratedExerciseUpdate } from '@/components/PostWorkoutAiCalibrationModal';
import { resolveTodayRoutineStatus } from '@/lib/aiRoutineEngine';
import { formatMmSs, getDailyMotivationalQuote, MODE_META } from '@/lib/formatters';
import {
  Activity,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Heart,
  Play,
  Plus,
  Sparkles,
  Timer,
  Trash2,
  X,
  Zap,
} from 'lucide-react';

const ExercisePickerModal = dynamic(
  () => import('@/components/ExercisePickerModal').then((m) => m.ExercisePickerModal),
  { ssr: false }
);
const PostWorkoutAiCalibrationModal = dynamic(
  () =>
    import('@/components/PostWorkoutAiCalibrationModal').then(
      (m) => m.PostWorkoutAiCalibrationModal
    ),
  { ssr: false }
);

export function WorkoutStudio() {
  const {
    user,
    routine,
    sessions,
    loadRoutineDayIntoWorkout,
    setActiveRoutineDayForToday,
    addRoutineExerciseToWorkout,
    adaptRoutineOnSkippedDay,
    setOpenRoutineModal,
    setOpenRationaleModal,
    activeWorkout,
    updateWorkoutTitle,
    updateWorkoutCustomDate,
    addBlockToWorkout,
    removeBlockFromWorkout,
    updateBlockTitle,
    removeTimerLog,
    batchCalibrateExercises,
    finishAndAnalyzeWorkout,
    clearActiveWorkoutBlocks,
    setActiveTab,
  } = useKairos();
  const { snapshot: timerSnapshot } = useTimerEngine();
  const { deviceConnected } = useHeartRateTelemetry();

  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const calibFinishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [showAddModeSheet, setShowAddModeSheet] = useState(false);
  const [showCalibrationModal, setShowCalibrationModal] = useState(false);
  const [uncalibratedExercises, setUncalibratedExercises] = useState<WorkoutExercise[]>([]);
  const [showTimerLogs, setShowTimerLogs] = useState(false);
  const [showExerciseSuggestions, setShowExerciseSuggestions] = useState(false);
  const [hasManuallyEditedTitle, setHasManuallyEditedTitle] = useState(false);
  const [selectedSuggestionDayId, setSelectedSuggestionDayId] = useState<string | null>(null);
  const [loadedDayFeedback, setLoadedDayFeedback] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  const [dailyQuote, setDailyQuote] = useState(() => getDailyMotivationalQuote(new Date(2026, 0, 1)));
  const [pickerTarget, setPickerTarget] = useState<{
    blockId: string;
    mode: TrainingMode;
    cardioDiscipline?: CardioDiscipline;
  } | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    setDailyQuote(getDailyMotivationalQuote(new Date()));
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      clearInterval(id);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (calibFinishTimerRef.current) clearTimeout(calibFinishTimerRef.current);
    };
  }, []);

  const todayRoutine = useMemo(
    () => resolveTodayRoutineStatus(routine, sessions),
    [routine, sessions]
  );

  // Active (non-rest) days in the user's routine
  const activeRoutineDays = useMemo(
    () => (routine?.days ?? []).filter((d) => !d.isRestDay),
    [routine]
  );

  // Default suggestion day = today's scheduled day (if active & populated), else first populated active routine day
  useEffect(() => {
    if (!routine) {
      setSelectedSuggestionDayId(null);
      return;
    }
    setSelectedSuggestionDayId((prev) => {
      if (prev && routine.days.some((d) => d.id === prev && !d.isRestDay)) {
        return prev;
      }
      if (
        todayRoutine.todayPlan &&
        !todayRoutine.todayPlan.isRestDay &&
        todayRoutine.todayPlan.exercises.length > 0
      ) {
        return todayRoutine.todayPlan.id;
      }
      const firstPopulated = activeRoutineDays.find((d) => d.exercises.length > 0);
      if (firstPopulated) return firstPopulated.id;
      if (todayRoutine.todayPlan && !todayRoutine.todayPlan.isRestDay) {
        return todayRoutine.todayPlan.id;
      }
      return activeRoutineDays[0]?.id ?? null;
    });
  }, [routine, todayRoutine.todayPlan, activeRoutineDays]);

  const activeSuggestionDay = useMemo(() => {
    if (!routine) return null;
    if (selectedSuggestionDayId) {
      const found = routine.days.find((d) => d.id === selectedSuggestionDayId);
      if (found) return found;
    }
    if (
      todayRoutine.todayPlan &&
      !todayRoutine.todayPlan.isRestDay &&
      todayRoutine.todayPlan.exercises.length > 0
    ) {
      return todayRoutine.todayPlan;
    }
    return (
      activeRoutineDays.find((d) => d.exercises.length > 0) ??
      (!todayRoutine.todayPlan?.isRestDay ? todayRoutine.todayPlan : activeRoutineDays[0] ?? null)
    );
  }, [activeRoutineDays, routine, selectedSuggestionDayId, todayRoutine.todayPlan]);

  const handleLoadFullRoutineDay = (dayToLoad: NonNullable<typeof activeSuggestionDay>) => {
    setSelectedSuggestionDayId(dayToLoad.id);
    setHasManuallyEditedTitle(false);
    loadRoutineDayIntoWorkout(dayToLoad);
    const countLabel =
      dayToLoad.exercises.length > 0 ? `${dayToLoad.exercises.length} ejercicios` : 'ejercicios IA';
    setLoadedDayFeedback(
      `✓ ${dayToLoad.label} · ${dayToLoad.focusTitle} (${countLabel}) cargado en tu entrenamiento de hoy.`
    );
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setLoadedDayFeedback(null), 4000);
  };

  // Synchronize session title to active day focusTitle automatically unless user manually typed a custom title
  useEffect(() => {
    if (!hasManuallyEditedTitle && activeSuggestionDay?.focusTitle) {
      if (
        !activeWorkout.title ||
        activeWorkout.title === activeWorkout.titlePlaceholder?.replace(/^Ej:\s*/i, '').trim()
      ) {
        updateWorkoutTitle(activeSuggestionDay.focusTitle);
      }
    }
  }, [
    activeSuggestionDay?.focusTitle,
    activeWorkout.title,
    activeWorkout.titlePlaceholder,
    hasManuallyEditedTitle,
    updateWorkoutTitle,
  ]);

  // Track which exercises are already added in today's active workout
  const addedCatalogIdsAndNames = useMemo(() => {
    const ids = new Set<string>();
    const names = new Set<string>();
    for (const blk of activeWorkout.blocks) {
      for (const ex of blk.exercises) {
        if (ex.catalogId) ids.add(ex.catalogId);
        names.add(ex.name.trim().toLowerCase());
      }
    }
    return { ids, names };
  }, [activeWorkout.blocks]);

  const activeModes = useMemo(
    () => Array.from(new Set(activeWorkout.blocks.map((b) => b.mode))),
    [activeWorkout.blocks]
  );

  const totalExercisesCount = useMemo(
    () => activeWorkout.blocks.reduce((acc, b) => acc + b.exercises.length, 0),
    [activeWorkout.blocks]
  );

  // Weekly consistency strip (L M X J V S D) & live session progress
  const weeklyActivity = useMemo(() => {
    const now = new Date();
    const todayYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const yesterdayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayYmd = `${yesterdayDate.getFullYear()}-${String(
      yesterdayDate.getMonth() + 1
    ).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

    const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon...
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset);

    const trainedDaysSet = new Set<string>();
    for (const s of sessions) {
      if (s.dateIso) {
        const sd = new Date(s.dateIso);
        if (!Number.isNaN(sd.getTime())) {
          const ymd = `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, '0')}-${String(
            sd.getDate()
          ).padStart(2, '0')}`;
          trainedDaysSet.add(ymd);
        } else {
          trainedDaysSet.add(s.dateIso.slice(0, 10));
        }
      }
    }

    const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    const days = labels.map((lbl, idx) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const isToday = iso === todayYmd;
      const isFuture = iso > todayYmd;
      const trained = trainedDaysSet.has(iso);
      return { lbl, iso, isToday, isFuture, trained };
    });

    const weekCount = days.filter((d) => d.trained).length;
    return { days, weekCount, todayYmd, yesterdayYmd };
  }, [sessions]);

  const liveWorkoutStats = useMemo(() => {
    let totalSets = 0;
    let completedSets = 0;
    let tonnageKg = 0;

    for (const b of activeWorkout.blocks) {
      for (const ex of b.exercises) {
        for (const s of ex.hypertrophySets ?? []) {
          totalSets++;
          if (s.completed) {
            completedSets++;
            tonnageKg += (s.weightKg || 0) * (s.reps || 0);
          }
        }
        for (const s of ex.strengthSets ?? []) {
          totalSets++;
          if (s.completed) {
            completedSets++;
            tonnageKg += (s.weightKg || 0) * (s.reps || 0);
          }
        }
        for (const s of ex.calisthenicsDynamicSets ?? []) {
          totalSets++;
          if (s.completed) {
            completedSets++;
            tonnageKg += Math.max(0, s.addedWeightKg || 0) * (s.reps || 0);
          }
        }
        for (const s of ex.calisthenicsIsometricSets ?? []) {
          totalSets++;
          if (s.completed) completedSets++;
        }
        for (const s of ex.hyroxSets ?? []) {
          totalSets++;
          if (s.completed) completedSets++;
        }
        for (const s of ex.jumpRopeSets ?? []) {
          totalSets++;
          if (s.completed) completedSets++;
        }
        for (const s of ex.runningSets ?? []) {
          totalSets++;
          if (s.completed) completedSets++;
        }
        for (const s of ex.swimmingSets ?? []) {
          totalSets++;
          if (s.completed) completedSets++;
        }
        for (const s of ex.cyclingSets ?? []) {
          totalSets++;
          if (s.completed) completedSets++;
        }
      }
    }

    const pct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    return { totalSets, completedSets, pct, tonnageKg: Math.round(tonnageKg) };
  }, [activeWorkout.blocks]);

  const dynamicExamplePlaceholder = useMemo(() => {
    if (activeWorkout.titlePlaceholder) return activeWorkout.titlePlaceholder;
    if (activeModes.length > 0) {
      const names = activeModes.map((m) => MODE_META[m].label).join(' + ');
      return `Ej: ${names}`;
    }
    if (todayRoutine.todayPlan && !todayRoutine.todayPlan.isRestDay) {
      return `Ej: ${todayRoutine.todayPlan.focusTitle}`;
    }
    return 'Ej: Torso Fuerza — Día 1';
  }, [activeModes, activeWorkout.titlePlaceholder, todayRoutine.todayPlan]);

  const handleFinishSession = () => {
    const fallbackTitle =
      activeWorkout.title.trim() ||
      activeSuggestionDay?.focusTitle ||
      todayRoutine.todayPlan?.focusTitle ||
      activeWorkout.titlePlaceholder?.replace(/^Ej:\s*/i, '').trim() ||
      'Entrenamiento del día';

    if (!activeWorkout.title.trim()) {
      updateWorkoutTitle(fallbackTitle);
    }

    const allExercises = activeWorkout.blocks.flatMap((b) => b.exercises);
    const uncalibrated = allExercises.filter(
      (ex) =>
        ex.catalogId.startsWith('custom') ||
        ex.muscleGroup === 'Personalizado' ||
        ex.muscleGroup === 'Músculo Principal'
    );

    if (uncalibrated.length > 0) {
      setUncalibratedExercises(uncalibrated);
      setShowCalibrationModal(true);
      return;
    }

    finishAndAnalyzeWorkout();
  };

  const handleConfirmCalibration = (calibrations: CalibratedExerciseUpdate[]) => {
    batchCalibrateExercises(calibrations);
    setShowCalibrationModal(false);
    if (calibFinishTimerRef.current) clearTimeout(calibFinishTimerRef.current);
    calibFinishTimerRef.current = setTimeout(() => {
      finishAndAnalyzeWorkout();
    }, 60);
  };

  // Only show Intervals and Isometric timers (never Rest timers)
  const timerLogs = useMemo(
    () => (activeWorkout.timerLogs ?? []).filter((t) => t.kind !== 'rest'),
    [activeWorkout.timerLogs]
  );

  const hasSaveCta = totalExercisesCount > 0 || timerLogs.length > 0;
  const floatingTimerVisible =
    timerSnapshot.isActive || Boolean(timerSnapshot.lastAutoSavedNotice);
  const contentPaddingBottomClass =
    floatingTimerVisible && deviceConnected
      ? 'pb-[calc(var(--k-content-pb,70px)+7.25rem)]'
      : floatingTimerVisible
        ? 'pb-[calc(var(--k-content-pb,70px)+3.75rem)]'
        : deviceConnected
          ? 'pb-[calc(var(--k-content-pb,70px)+3.25rem)]'
          : hasSaveCta
            ? 'pb-[calc(var(--k-content-pb,70px)+2rem)]'
            : 'pb-[var(--k-content-pb,70px)]';

  return (
    <div className={contentPaddingBottomClass}>
      {/* ================= SERENE GOTHIC TOP BAR (ADAPTIVE SAFE AREA) ================= */}
      <header className="sticky top-0 z-30 border-b border-stoneborder bg-background/95 backdrop-blur-md px-2.5 min-[390px]:px-3.5 ios-header-safe-pt pb-2.5 transition-colors duration-200 overflow-x-clip">
        <div className="flex items-center justify-between gap-1.5 min-[390px]:gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 shrink-0">
            <span className="font-gothic text-[13px] min-[390px]:text-sm font-bold tracking-[0.12em] min-[390px]:tracking-[0.2em] text-brand select-none shrink-0 whitespace-nowrap">
              KAIROS
            </span>
            <span className="hidden min-[390px]:inline-flex shrink-0">
              <GabiHeaderCompanion active={shouldActivateGabiTheme(user)} />
            </span>
          </div>

          <div className="flex items-center gap-1 min-[390px]:gap-1.5 shrink-0 min-w-0">
            <AppUpdateButton compact />
            <SoundSettingsButton />

            <button
              type="button"
              onClick={() => setActiveTab('timer')}
              aria-label="Abrir Pulsómetro y Telemetría Cardíaca Live"
              title="Abrir Pulsómetro y Telemetría Cardíaca Live"
              className="k-press inline-flex h-8 w-8 min-[390px]:h-9 min-[390px]:w-9 items-center justify-center rounded-xl border border-stoneborder bg-surface text-brand-muted hover:border-gothic/50 hover:text-brand transition-colors duration-150 ease-kairos shrink-0"
            >
              <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500/20" />
            </button>

            <button
              type="button"
              onClick={() => setOpenRoutineModal(true)}
              aria-label="Gestionar mi rutina"
              className="k-press inline-flex h-8 min-[390px]:h-9 items-center gap-1 min-[390px]:gap-1.5 rounded-xl border border-stoneborder bg-surface px-2 min-[390px]:px-2.5 text-[11px] font-medium text-brand-muted hover:border-gothic/50 hover:text-brand transition-colors duration-150 ease-kairos shrink-0 whitespace-nowrap"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-gothic shrink-0" />
              <span>Rutina</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="px-3.5 sm:px-4 pt-3 space-y-3">
        {/* ================= DAILY QUOTE & TODAY'S ROUTINE + ORDERED EXERCISE SUGGESTIONS ================= */}
        <section className="rounded-2xl border border-stoneborder bg-surface p-3.5 space-y-2.5 kairos-card-alive">
          {/* Motivational Quote + Weekly Consistency Strip */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 min-w-0">
              {user?.displayName ? (
                <span className="truncate text-[11px] font-semibold tracking-wide text-gothic min-w-0">
                  ❖ {user.displayName}
                </span>
              ) : (
                <span className="truncate text-[11px] font-semibold tracking-wide text-gothic min-w-0">
                  ❖ Atleta KAIROS
                </span>
              )}

              {/* Weekly Consistency Dots (L M X J V S D) — Tappable 28px targets */}
              <div
                className="flex items-center gap-[3px] min-[390px]:gap-1 shrink-0"
                title="Toca un día pasado si olvidaste registrar tu entrenamiento"
              >
                {weeklyActivity.days.map((d) => {
                  const isSelectedPastDay = activeWorkout.customDateYmd === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      disabled={d.isFuture}
                      onClick={() => {
                        if (d.isToday) {
                          updateWorkoutCustomDate(undefined);
                        } else if (!d.isFuture) {
                          updateWorkoutCustomDate(d.iso);
                        }
                      }}
                      title={
                        d.isToday
                          ? `Hoy (${d.iso})`
                          : d.isFuture
                            ? `${d.lbl} (${d.iso})`
                            : `Registrar entrenamiento en ${d.lbl} (${d.iso})`
                      }
                      className={`k-press flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-full text-[10px] font-bold tabular-nums transition-[transform,background-color,border-color,color] duration-150 ease-kairos ${
                        isSelectedPastDay
                          ? 'bg-gothic/25 border border-gothic text-brand ring-2 ring-gothic/40'
                          : d.trained
                            ? 'bg-status-advance/20 border border-status-advance/70 text-brand'
                            : d.isToday
                              ? 'border border-gothic/80 bg-gothic/15 text-gothic'
                              : d.isFuture
                                ? 'border border-stoneborder/40 bg-background/30 text-brand-subtle/50 cursor-default'
                                : 'border border-stoneborder bg-background/60 text-brand-subtle hover:border-gothic/50'
                      }`}
                    >
                      {d.trained ? '✓' : d.lbl}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="font-gothic text-[11.5px] text-brand leading-snug line-clamp-2">
              {dailyQuote.text}
            </p>
          </div>

          <div className="gothic-divider" />

          {/* Routine Status & Ordered Quick-Add Suggestions for Today */}
          {routine && todayRoutine.todayPlan ? (
            <div className="space-y-2.5">
              {/* Missed Yesterday Recovery Suggestion */}
              {todayRoutine.missedPreviousDayPlan && !todayRoutine.isAdaptedToday && (
                <div className="rounded-xl border border-gothic/35 bg-background/80 p-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs text-brand-muted leading-snug">
                    Ayer quedó pendiente{' '}
                    <strong className="text-brand">
                      {todayRoutine.missedPreviousDayPlan.focusTitle}
                    </strong>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      adaptRoutineOnSkippedDay(
                        'recover_yesterday',
                        todayRoutine.missedPreviousDayPlan
                      )
                    }
                    className="k-press shrink-0 min-h-[34px] rounded-lg border border-gothic/50 bg-gothic/15 px-2.5 py-1 text-[11px] font-semibold text-brand"
                  >
                    Retomar hoy
                  </button>
                </div>
              )}

              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-gothic/40 bg-gothic/10 px-1.5 py-0.5 text-[10px] tabular-nums text-gothic">
                      {todayRoutine.todayDateLabelEs}
                    </span>
                    <span className="inline-flex items-center rounded-md border border-stoneborder bg-background/80 px-1.5 py-0.5 text-[10px] text-brand-muted">
                      {todayRoutine.scheduleModeLabelEs}
                    </span>
                    {todayRoutine.todayPlan.isRestDay && (
                      <span className="inline-flex items-center rounded-md border border-stoneborder bg-background px-1.5 py-0.5 text-[10px] text-brand-muted">
                        Descanso
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
                    <span className="text-[11px] text-brand-muted">
                      {todayRoutine.completedToday
                        ? 'Cumplido hoy'
                        : activeSuggestionDay
                          ? `${activeSuggestionDay.label} ·`
                          : 'Hoy ·'}
                    </span>
                    <h2 className="text-[13.5px] font-semibold text-brand leading-tight">
                      {activeSuggestionDay?.focusTitle ?? todayRoutine.todayPlan.focusTitle}
                    </h2>
                  </div>
                  {todayRoutine.adaptationMessage && (
                    <p className="text-[11px] text-gothic leading-snug">
                      {todayRoutine.adaptationMessage}
                    </p>
                  )}
                </div>

                {routine.rationale && (
                  <button
                    type="button"
                    onClick={() => setOpenRationaleModal(true)}
                    className="shrink-0 text-[11px] text-gothic hover:underline pt-0.5"
                  >
                    ¿Por qué?
                  </button>
                )}
              </div>

              {loadedDayFeedback && (
                <div className="k-pop-in rounded-xl border border-status-advance/45 bg-status-advance/15 px-3 py-2 text-xs font-medium text-brand flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-status-advance shrink-0" />
                  <span>{loadedDayFeedback}</span>
                </div>
              )}

              {/* Day switcher pills so user can see and select any active day of their routine */}
              {activeRoutineDays.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  {activeRoutineDays.map((d) => {
                    const isSelected = activeSuggestionDay?.id === d.id;
                    const isTodayPlan = todayRoutine.todayPlan?.id === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setSelectedSuggestionDayId(d.id);
                          setActiveRoutineDayForToday(d.id);
                          if (!hasManuallyEditedTitle) {
                            updateWorkoutTitle(d.focusTitle);
                          }
                        }}
                        className={`k-press shrink-0 min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] transition-colors duration-150 ease-kairos ${
                          isSelected
                            ? 'border-gothic/70 bg-elevated text-brand font-semibold shadow-sm'
                            : 'border-stoneborder bg-background/60 text-brand-muted hover:text-brand'
                        }`}
                      >
                        {d.label}
                        {isTodayPlan ? ' (Hoy)' : ''}
                        {d.focusTitle ? ` · ${d.focusTitle}` : ''}{' '}
                        <span className="font-mono text-[10px] text-gothic">
                          ({Array.isArray(d.exercises) ? d.exercises.length : 0})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* OPTIONAL COLLAPSIBLE SUGGESTIONS SECTION */}
              {activeSuggestionDay && activeSuggestionDay.exercises.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-stoneborder/50">
                  <button
                    type="button"
                    onClick={() => setShowExerciseSuggestions((v) => !v)}
                    className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left text-xs font-medium text-brand-muted hover:text-brand transition-colors duration-150"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Sparkles className="h-3.5 w-3.5 text-gothic shrink-0" />
                      <span className="truncate">
                        Ejercicios de {activeSuggestionDay.label}
                        {activeSuggestionDay.focusTitle ? ` (${activeSuggestionDay.focusTitle})` : ''}
                      </span>
                      <span className="shrink-0 rounded-full bg-background border border-stoneborder px-1.5 py-0.5 text-[10px] font-mono text-gothic">
                        {activeSuggestionDay.exercises.length}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0 text-[11px] text-gothic">
                      <span>{showExerciseSuggestions ? 'Ocultar' : 'Ver'}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-brand-muted transition-transform duration-200 ease-kairos ${
                          showExerciseSuggestions ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {showExerciseSuggestions && (
                    <div className="k-pop-in flex flex-col gap-1.5 pt-0.5">
                      {activeSuggestionDay.exercises.map((pres, index) => {
                        const alreadyAdded =
                          addedCatalogIdsAndNames.ids.has(pres.catalogId) ||
                          addedCatalogIdsAndNames.names.has(pres.name.trim().toLowerCase());

                        return (
                          <button
                            key={`${pres.catalogId}_${index}`}
                            type="button"
                            onClick={() =>
                              addRoutineExerciseToWorkout(pres, activeSuggestionDay.focusTitle)
                            }
                            className={`k-press flex min-h-[40px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors duration-150 ease-kairos ${
                              alreadyAdded
                                ? 'border-gothic/45 bg-gothic/15 text-brand'
                                : 'border-stoneborder bg-background/90 text-brand hover:border-gothic/60'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="font-mono text-[10px] text-gothic shrink-0">
                                {index + 1}.
                              </span>
                              <span className="truncate font-medium">{pres.name}</span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                              <span className="text-[11px] text-brand-muted tabular-nums">
                                {pres.sets}×{pres.repRangeLabel.replace(/\s*reps?/i, '')}
                              </span>
                              {pres.targetWeightKg !== undefined && pres.targetWeightKg > 0 && (
                                <span className="text-[11px] font-semibold text-gothic tabular-nums">
                                  {pres.targetWeightKg}kg
                                </span>
                              )}
                              {alreadyAdded ? (
                                <Check className="h-3.5 w-3.5 text-gothic shrink-0" />
                              ) : (
                                <Plus className="h-3.5 w-3.5 text-brand-muted shrink-0" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Empty day guard if user clicks a day pill that has 0 exercises */}
              {activeSuggestionDay &&
                !activeSuggestionDay.isRestDay &&
                activeSuggestionDay.exercises.length === 0 && (
                  <div className="rounded-xl border border-mode-strength/45 bg-mode-strength/12 p-3 space-y-2">
                    <p className="text-xs text-brand leading-snug">
                      El <strong>{activeSuggestionDay.label}</strong> (
                      <strong>{activeSuggestionDay.focusTitle}</strong>) aún no tiene ejercicios
                      asignados en tu rutina.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadFullRoutineDay(activeSuggestionDay)}
                        className="k-press min-h-[42px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-elevated border border-gothic/50 py-2 px-3 text-xs font-semibold text-brand hover:border-gothic"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-gothic" />
                        Completar {activeSuggestionDay.focusTitle} con IA y Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenRoutineModal(true)}
                        className="k-press min-h-[42px] rounded-xl border border-stoneborder bg-background py-2 px-3 text-xs text-brand-muted hover:text-brand"
                      >
                        Editar rutina
                      </button>
                    </div>
                  </div>
                )}

              {activeSuggestionDay && activeSuggestionDay.exercises.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadFullRoutineDay(activeSuggestionDay)}
                    className="k-press min-h-[44px] flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gothic/15 border border-gothic/60 py-2.5 px-3 text-xs font-semibold text-brand shadow-sm hover:border-gothic hover:bg-gothic/25 transition-colors duration-150 ease-kairos"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0 fill-current text-gothic" />
                    <span className="truncate">
                      Cargar {activeSuggestionDay.label} · {activeSuggestionDay.focusTitle}
                    </span>
                  </button>

                  {!todayRoutine.todayPlan.isRestDay && !todayRoutine.completedToday && (
                    <button
                      type="button"
                      onClick={() => adaptRoutineOnSkippedDay('skip_today')}
                      className="k-press shrink-0 min-h-[44px] rounded-xl border border-stoneborder bg-background py-2.5 px-3 text-xs text-brand-muted hover:text-brand transition-colors duration-150"
                    >
                      Saltar hoy
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-brand-muted">
                Sin rutina diaria configurada aún.
              </span>
              <button
                type="button"
                onClick={() => setOpenRoutineModal(true)}
                className="k-press inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-gothic/40 bg-gothic/10 px-3 py-1.5 text-xs font-medium text-brand"
              >
                <Sparkles className="h-3.5 w-3.5 text-gothic" />
                Crear o importar rutina
              </button>
            </div>
          )}
        </section>

        {/* ================= SESSION TITLE & RETROACTIVE DATE SELECTOR ================= */}
        <div className="space-y-2">
          {/* Retroactive / Forgotten Workout Date Selector */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-stoneborder bg-surface/80 px-3 py-1.5">
            <div className="flex items-center gap-1.5 text-[11px]">
              <CalendarCheck className="h-3.5 w-3.5 text-gothic shrink-0" />
              <span className="text-brand-muted">Fecha de registro:</span>
              <span
                className={`font-semibold ${
                  activeWorkout.customDateYmd &&
                  activeWorkout.customDateYmd !== weeklyActivity.todayYmd
                    ? 'text-mode-strength'
                    : 'text-brand'
                }`}
              >
                {!activeWorkout.customDateYmd ||
                activeWorkout.customDateYmd === weeklyActivity.todayYmd
                  ? 'Hoy'
                  : activeWorkout.customDateYmd === weeklyActivity.yesterdayYmd
                    ? `Ayer (${activeWorkout.customDateYmd})`
                    : activeWorkout.customDateYmd}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateWorkoutCustomDate(undefined)}
                className={`rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors ${
                  !activeWorkout.customDateYmd ||
                  activeWorkout.customDateYmd === weeklyActivity.todayYmd
                    ? 'border-gothic/60 bg-gothic/15 text-gothic font-semibold'
                    : 'border-stoneborder bg-background text-brand-muted hover:text-brand'
                }`}
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => updateWorkoutCustomDate(weeklyActivity.yesterdayYmd)}
                className={`rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors ${
                  activeWorkout.customDateYmd === weeklyActivity.yesterdayYmd
                    ? 'border-mode-strength/60 bg-mode-strength/15 text-brand font-semibold'
                    : 'border-stoneborder bg-background text-brand-muted hover:text-brand'
                }`}
              >
                Ayer
              </button>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="date"
                  max={weeklyActivity.todayYmd}
                  value={activeWorkout.customDateYmd || weeklyActivity.todayYmd}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val || val === weeklyActivity.todayYmd) {
                      updateWorkoutCustomDate(undefined);
                    } else {
                      updateWorkoutCustomDate(val);
                    }
                  }}
                  className="sr-only"
                />
                <span className="rounded-lg border border-stoneborder bg-background px-2 py-1 text-[10px] text-brand-muted hover:border-gothic/50 hover:text-brand">
                  Otro día…
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="workout-title-input" className="text-xs text-brand-muted">
              {activeWorkout.customDateYmd &&
              activeWorkout.customDateYmd !== weeklyActivity.todayYmd
                ? `Título de la sesión (${activeWorkout.customDateYmd})`
                : 'Título de la sesión de hoy'}
            </label>
            {activeWorkout.blocks.length > 0 && (
              <button
                type="button"
                onClick={clearActiveWorkoutBlocks}
                className="text-xs text-brand-subtle hover:text-brand"
              >
                Limpiar
              </button>
            )}
          </div>

          <input
            ref={titleInputRef}
            id="workout-title-input"
            type="text"
            value={activeWorkout.title}
            onChange={(e) => {
              setHasManuallyEditedTitle(true);
              updateWorkoutTitle(e.target.value);
            }}
            placeholder={dynamicExamplePlaceholder}
            className="w-full rounded-xl border border-stoneborder bg-surface px-3.5 py-2.5 text-[16px] font-medium text-brand placeholder-brand-subtle transition-colors focus:border-gothic focus:outline-none"
          />

          <p className="text-[11px] text-brand-subtle">
            {activeWorkout.title.trim()
              ? 'Puedes editar este título si lo deseas antes de guardar tu sesión.'
              : `Opcional · Se guardará automáticamente como "${
                  activeSuggestionDay?.focusTitle || 'Entrenamiento del día'
                }".`}
          </p>

          {activeWorkout.firstExerciseAddedAtMs && totalExercisesCount > 0 && nowMs > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-brand-muted tabular-nums">
              <Clock className="h-3 w-3 text-gothic" />
              <span>
                Primer ejercicio añadido{' '}
                {(() => {
                  const min = Math.max(
                    0,
                    Math.floor((nowMs - activeWorkout.firstExerciseAddedAtMs) / 60000)
                  );
                  if (min < 60) return `hace ${min} min`;
                  const hrs = Math.floor(min / 60);
                  const remMin = min % 60;
                  return `hace ${hrs}h ${remMin}m`;
                })()}
              </span>
              <span>·</span>
              <span className="text-gothic">
                Auto-guardado en{' '}
                {(() => {
                  const rem = Math.max(
                    0,
                    Math.floor(
                      (135 * 60 * 1000 - (nowMs - activeWorkout.firstExerciseAddedAtMs)) / 60000
                    )
                  );
                  if (rem <= 0) return 'proceso...';
                  if (rem < 60) return `${rem} min`;
                  const hrs = Math.floor(rem / 60);
                  const remMin = rem % 60;
                  return `${hrs}h ${remMin}m`;
                })()}
              </span>
            </div>
          )}
        </div>

        {/* ================= AUTO-RECORDED INTERVALS & ISOMETRICS ONLY ================= */}
        {timerLogs.length > 0 && (
          <div className="rounded-2xl border border-stoneborder bg-surface overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTimerLogs((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 text-left"
            >
              <div className="flex items-center gap-2 text-xs text-brand-muted">
                <Timer className="h-3.5 w-3.5 text-gothic" />
                <span>Intervalos e isometrías hoy ({timerLogs.length})</span>
              </div>
              {showTimerLogs ? (
                <ChevronUp className="h-3.5 w-3.5 text-brand-subtle" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-brand-subtle" />
              )}
            </button>

            {showTimerLogs && (
              <div className="divide-y divide-stoneborder border-t border-stoneborder bg-background/50 px-4 py-1">
                {timerLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="truncate font-medium text-brand block">{log.label}</span>
                      <span className="text-[11px] text-brand-muted tabular-nums">
                        {formatMmSs(log.elapsedSeconds)} ·{' '}
                        {log.endedReason === 'completed' ? 'Completado' : 'Detenido'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTimerLog(log.id)}
                      className="p-1 text-brand-subtle hover:text-brand"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= LIVE SESSION PROGRESS BAR & TONNAGE HUD ================= */}
        {liveWorkoutStats.totalSets > 0 && (
          <div className="rounded-2xl border border-stoneborder bg-surface p-3 space-y-2 kairos-card-alive">
            <div className="flex items-center justify-between gap-2 text-xs min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`inline-flex h-2 w-2 shrink-0 rounded-full ${
                    liveWorkoutStats.pct === 100
                      ? 'bg-status-advance ring-2 ring-status-advance/35'
                      : 'bg-gothic motion-safe:animate-pulse'
                  }`}
                />
                <span className="truncate font-semibold text-brand">
                  {liveWorkoutStats.pct === 100
                    ? '¡Sesión 100% completada!'
                    : `Progreso: ${liveWorkoutStats.completedSets}/${liveWorkoutStats.totalSets} series`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 text-[11px] tabular-nums">
                {liveWorkoutStats.tonnageKg > 0 && (
                  <span className="rounded-md border border-stoneborder bg-background/80 px-1.5 py-0.5 text-brand-muted tabular-nums">
                    {liveWorkoutStats.tonnageKg.toLocaleString('es-ES')} kg
                  </span>
                )}
                <span
                  className={`font-bold tabular-nums ${
                    liveWorkoutStats.pct === 100 ? 'text-status-advance' : 'text-gothic'
                  }`}
                >
                  {liveWorkoutStats.pct}%
                </span>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-background border border-stoneborder/70">
              <div
                className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-kairos ${
                  liveWorkoutStats.pct === 100 ? 'bg-status-advance' : 'bg-gothic'
                }`}
                style={{
                  transform: `scaleX(${
                    liveWorkoutStats.completedSets === 0
                      ? 0
                      : Math.max(0.04, Math.min(1, liveWorkoutStats.pct / 100))
                  })`,
                }}
              />
            </div>
          </div>
        )}

        {/* ================= WORKOUT BLOCKS ================= */}
        <div className="space-y-3">
          {activeWorkout.blocks.map((block) => {
            const meta = MODE_META[block.mode];

            return (
              <section
                key={block.id}
                className="rounded-2xl border border-stoneborder bg-surface p-3 sm:p-3.5 space-y-3 kairos-card-alive"
              >
                {/* Clean Block Header with vibrant discipline accent dot */}
                <div className="flex items-center justify-between gap-2 border-b border-stoneborder pb-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.accentHex }}
                    />
                    <input
                      type="text"
                      value={block.title}
                      aria-label="Título del bloque"
                      onChange={(e) => updateBlockTitle(block.id, e.target.value)}
                      className="w-full min-w-0 truncate bg-transparent font-gothic text-[16px] font-semibold text-brand focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeBlockFromWorkout(block.id)}
                    aria-label="Eliminar bloque"
                    className="k-press min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-brand-subtle hover:text-status-regress"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Exercises */}
                <div className="space-y-3.5">
                  {block.exercises.map((ex) => (
                    <PolymorphicExerciseCard key={ex.id} blockId={block.id} exercise={ex} />
                  ))}
                </div>

                {/* Add Exercise Trigger */}
                <button
                  type="button"
                  onClick={() =>
                    setPickerTarget({
                      blockId: block.id,
                      mode: block.mode,
                      cardioDiscipline: block.cardioDiscipline,
                    })
                  }
                  className="k-press min-h-[42px] w-full flex items-center justify-center gap-1.5 rounded-xl border border-stoneborder bg-background/70 py-2 text-xs font-medium text-brand-muted hover:border-gothic/50 hover:text-brand transition-colors duration-150"
                >
                  <Plus className="h-3.5 w-3.5 text-gothic" />
                  Añadir ejercicio ({meta.label})
                </button>
              </section>
            );
          })}
        </div>

        {/* ================= ADD MODE BUTTON ================= */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowAddModeSheet((v) => !v)}
            className="k-press min-h-[46px] w-full flex items-center justify-between rounded-2xl border border-stoneborder bg-surface px-4 py-3 text-left transition-colors duration-150 hover:border-gothic/50 kairos-card-alive"
          >
            <div className="flex items-center gap-2.5">
              <Plus className="h-4 w-4 text-gothic" />
              <span className="text-xs font-semibold text-brand">
                Añadir Bloque de Entrenamiento
              </span>
            </div>
            <ChevronRight
              className={`h-4 w-4 text-brand-subtle transition-transform duration-200 ease-kairos ${
                showAddModeSheet ? 'rotate-90' : ''
              }`}
            />
          </button>

          {showAddModeSheet && (
            <div className="k-pop-in rounded-2xl border border-stoneborder bg-surface p-3 space-y-1.5">
              {(
                [
                  { mode: 'hypertrophy', icon: Dumbbell },
                  { mode: 'strength', icon: Zap },
                  { mode: 'calisthenics', icon: Activity },
                  { mode: 'hyrox', icon: Flame },
                ] as { mode: TrainingMode; icon: React.ComponentType<{ className?: string }> }[]
              ).map(({ mode, icon: Icon }) => {
                const m = MODE_META[mode];
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      addBlockToWorkout(mode);
                      setShowAddModeSheet(false);
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-stoneborder bg-background/70 px-3.5 py-2.5 text-left hover:border-gothic/50"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="shrink-0" style={{ color: m.accentHex }}>
                        <Icon className="h-4 w-4 shrink-0" />
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-brand block">{m.label}</span>
                        <span className="text-[11px] text-brand-muted">{m.description}</span>
                      </div>
                    </div>
                    <Plus className="h-3.5 w-3.5 text-brand-subtle" />
                  </button>
                );
              })}

              <div className="pt-2 border-t border-stoneborder">
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'jumprope', label: 'Cuerda' },
                      { id: 'running', label: 'Running' },
                      { id: 'swimming', label: 'Natación' },
                      { id: 'cycling', label: 'Bici / Remo' },
                    ] as { id: CardioDiscipline; label: string }[]
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        addBlockToWorkout('cardio', d.id);
                        setShowAddModeSheet(false);
                      }}
                      className="rounded-xl border border-stoneborder bg-background/70 px-3 py-2 text-left text-xs text-brand hover:border-gothic/50"
                    >
                      + {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================= FINISH & SAVE SESSION CTA ================= */}
        {hasSaveCta && (
          <div className="pt-1">
            <button
              type="button"
              onClick={handleFinishSession}
              className="k-press min-h-[46px] w-full flex items-center justify-center gap-2 rounded-2xl bg-gothic py-3 px-5 text-xs font-bold tracking-[0.02em] text-background shadow-md transition-opacity duration-200 hover:opacity-95"
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
              Finalizar y Guardar Sesión
            </button>
          </div>
        )}
      </div>

      {pickerTarget && (
        <ExercisePickerModal
          isOpen={true}
          onClose={() => setPickerTarget(null)}
          blockId={pickerTarget.blockId}
          mode={pickerTarget.mode}
          defaultCardioDiscipline={pickerTarget.cardioDiscipline}
        />
      )}

      {showCalibrationModal && (
        <PostWorkoutAiCalibrationModal
          isOpen={showCalibrationModal}
          uncalibratedExercises={uncalibratedExercises}
          onConfirm={handleConfirmCalibration}
          onCancel={() => {
            setShowCalibrationModal(false);
            finishAndAnalyzeWorkout();
          }}
        />
      )}
    </div>
  );
}
