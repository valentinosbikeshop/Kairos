'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTimerEngine } from '@/components/TimerEngine';
import { SoundSettingsButton } from '@/components/AudioMixerPanel';
import { formatMmSs, formatTimerMs, getDailyMotivationalQuote } from '@/lib/formatters';
import { TimerKind } from '@/types/kairos';
import { HeartRateMonitorWidget } from '@/components/HeartRateMonitorWidget';
import {
  AlertTriangle,
  Bell,
  Check,
  FastForward,
  Flame,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sliders,
  Square,
  Timer,
  X,
  XCircle,
} from 'lucide-react';

interface IntervalPresetItem {
  id: string;
  name: string;
  prep: number;
  work: number;
  rest: number;
  rnd: number;
}

const DEFAULT_INTERVAL_PRESETS: IntervalPresetItem[] = [
  { id: 'tabata', name: 'Tabata', prep: 5, work: 20, rest: 10, rnd: 8 },
  { id: 'emom', name: 'EMOM 45/15', prep: 5, work: 45, rest: 15, rnd: 10 },
  { id: 'cuerda', name: 'Cuerda', prep: 5, work: 90, rest: 30, rnd: 6 },
  { id: 'rounds3m', name: 'Rounds 3m', prep: 5, work: 180, rest: 60, rnd: 4 },
];

export function TimerProView() {
  const {
    snapshot,
    startRestTimer,
    startIntervalTimer,
    startIsometricTimer,
    togglePauseResume,
    adjustCurrentPhaseSeconds,
    skipCurrentPhase,
    stopTimer,
    cancelTimer,
    resetTimer,
    notificationPermission,
    requestNotificationPermission,
  } = useTimerEngine();

  const [labTab, setLabTab] = useState<TimerKind>('intervals');
  const [customRestSec, setCustomRestSec] = useState(90);

  // Intervals (hydration-safe: load localStorage presets in useEffect)
  const [intervalPresets, setIntervalPresets] = useState<IntervalPresetItem[]>(
    DEFAULT_INTERVAL_PRESETS
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem('kairos_interval_presets_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          parsed.every(
            (p) =>
              p &&
              typeof p.id === 'string' &&
              typeof p.name === 'string' &&
              Number.isFinite(p.work) &&
              Number.isFinite(p.rest) &&
              Number.isFinite(p.rnd)
          )
        ) {
          setIntervalPresets(parsed);
        }
      }
    } catch {
      // Fallback to defaults
    }
  }, []);

  const [editingPreset, setEditingPreset] = useState<IntervalPresetItem | null>(null);

  const [prepSec, setPrepSec] = useState(5);
  const [workSec, setWorkSec] = useState(45);
  const [intervalRestSec, setIntervalRestSec] = useState(15);
  const [rounds, setRounds] = useState(8);
  const [confirmCancelInterval, setConfirmCancelInterval] = useState(false);
  const [confirmCancelIsometric, setConfirmCancelIsometric] = useState(false);

  // Isometric
  const [isoPrepSec, setIsoPrepSec] = useState(5);
  const [isoHoldSec, setIsoHoldSec] = useState(15);

  const [dailyQuote, setDailyQuote] = useState(() => getDailyMotivationalQuote(new Date(2026, 0, 1)));

  useEffect(() => {
    setDailyQuote(getDailyMotivationalQuote(new Date()));
  }, []);

  // Reset cancellation confirmation when timer stops or naturally completes
  useEffect(() => {
    if (!snapshot.isActive) {
      setConfirmCancelInterval(false);
      setConfirmCancelIsometric(false);
    }
  }, [snapshot.isActive]);

  const handleSaveEditedPreset = (updated: IntervalPresetItem) => {
    setIntervalPresets((prev) => {
      const next = prev.map((p) => (p.id === updated.id ? updated : p));
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('kairos_interval_presets_v1', JSON.stringify(next));
        } catch {}
      }
      return next;
    });
    setPrepSec(updated.prep);
    setWorkSec(updated.work);
    setIntervalRestSec(updated.rest);
    setRounds(updated.rnd);
    setEditingPreset(null);
  };

  const ringRadius = 110;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const activeFraction = snapshot.isActive && Number.isFinite(snapshot.progressFraction)
    ? Math.max(0, Math.min(1, snapshot.progressFraction))
    : 1;
  const strokeDashoffset = ringCircumference * (1 - activeFraction);

  const ringStrokeHex = !snapshot.isActive
    ? 'rgb(var(--k-border))'
    : snapshot.phase === 'prep'
      ? '#F59E0B'
      : snapshot.phase === 'rest'
        ? '#38BDF8'
        : snapshot.phase === 'finished'
          ? '#10B981'
          : 'rgb(var(--k-gothic))';

  const statusHeadline = !snapshot.isActive
    ? 'En calma'
    : snapshot.phase === 'prep'
      ? 'Prepárate'
      : snapshot.phase === 'work'
        ? snapshot.kind === 'isometric'
          ? 'Mantén posición'
          : 'Trabajo activo'
        : snapshot.phase === 'finished'
          ? 'Completado'
          : 'Recuperación';

  const handlePrimaryPlay = () => {
    if (snapshot.isActive) {
      togglePauseResume();
      return;
    }
    if (labTab === 'rest') {
      startRestTimer(customRestSec, `Descanso ${customRestSec}s`);
    } else if (labTab === 'intervals') {
      startIntervalTimer({
        prepSeconds: Math.max(0, prepSec),
        workSeconds: Math.max(3, workSec || 45),
        restSeconds: Math.max(0, intervalRestSec),
        rounds: Math.max(1, rounds || 8),
        label: `Intervalos ${Math.max(3, workSec || 45)}s/${Math.max(0, intervalRestSec)}s`,
      });
    } else {
      startIsometricTimer({
        prepSeconds: Math.max(0, isoPrepSec),
        holdSeconds: Math.max(3, isoHoldSec || 15),
        label: `Isometría ${Math.max(3, isoHoldSec || 15)}s`,
      });
    }
  };

  const previewIdleMs =
    labTab === 'rest'
      ? customRestSec * 1000
      : labTab === 'intervals'
        ? workSec * 1000
        : isoHoldSec * 1000;

  return (
    <div className="px-4 sm:px-5 ios-page-safe-pt pb-[var(--k-content-pb)] space-y-3.5">
      {/* Clean Header with Full Sound Settings Modal Trigger */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-gothic text-xl font-semibold tracking-wide text-brand">
          Temporizador
        </h1>

        <SoundSettingsButton />
      </div>

      {/* Lock Screen Notification & Background Audio Permission Banner */}
      {notificationPermission === 'default' && (
        <button
          type="button"
          onClick={() => void requestNotificationPermission()}
          className="w-full flex items-center justify-between gap-2 rounded-2xl border border-gothic/40 bg-gothic/10 px-3 py-2 text-xs text-brand hover:bg-gothic/15 transition-colors k-pop-in k-press"
        >
          <div className="flex items-center gap-2 text-left min-w-0">
            <Bell className="h-4 w-4 text-gothic shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold text-gothic text-[11px] truncate">
                Activar avisos en Pantalla de Bloqueo
              </p>
              <p className="text-[10px] text-brand-muted leading-tight">
                Recibe avisos sonoros urgentes al bloquear
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-gothic px-2.5 py-1 text-[10px] font-semibold text-background shrink-0">
            Activar
          </span>
        </button>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-stoneborder bg-surface p-1">
        {(
          [
            { id: 'rest', label: 'Descanso', icon: Timer },
            { id: 'intervals', label: 'Intervalos', icon: Repeat },
            { id: 'isometric', label: 'Isometría', icon: Flame },
          ] as { id: TimerKind; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setLabTab(id)}
            className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-colors k-press ${
              labTab === id
                ? 'bg-elevated text-brand border border-stoneborder shadow-sm'
                : 'text-brand-muted hover:text-brand'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* Serene Circular Clock — Sized to fit inside ONE viewport on SE & iPhone 17 */}
      <div className="rounded-3xl border border-stoneborder bg-surface p-3.5 sm:p-4 flex flex-col items-center space-y-2.5 kairos-card-alive">
        <div className="relative flex items-center justify-center">
          <svg
            aria-hidden="true"
            focusable="false"
            className="h-44 w-44 sm:h-48 sm:w-48 -rotate-90 transform"
            viewBox="0 0 250 250"
          >
            <circle
              cx="125"
              cy="125"
              r={ringRadius}
              fill="none"
              stroke="rgb(var(--k-elevated))"
              strokeWidth="5.5"
            />
            <circle
              cx="125"
              cy="125"
              r={ringRadius}
              fill="none"
              stroke={ringStrokeHex}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset,stroke] duration-150"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
            <span className="font-gothic text-xs font-medium tracking-normal text-gothic">
              {statusHeadline}
            </span>

            <div className="mt-1 font-mono text-[32px] sm:text-4xl font-semibold tabular-nums tracking-tight text-brand">
              {snapshot.isActive
                ? snapshot.phase === 'finished'
                  ? '00:00.0'
                  : formatTimerMs(snapshot.phaseRemainingMs, true)
                : formatTimerMs(previewIdleMs, false)}
            </div>

            {snapshot.isActive && snapshot.kind === 'intervals' && (
              <span className="mt-1 text-xs text-brand-muted tabular-nums">
                Ronda {snapshot.currentRound} de {snapshot.totalRounds}
              </span>
            )}
          </div>
        </div>

        {/* Transport Controls */}
        <div className="w-full grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => adjustCurrentPhaseSeconds(-15)}
            disabled={!snapshot.isActive}
            className="min-h-[44px] rounded-xl border border-stoneborder bg-background py-2.5 text-xs font-medium tabular-nums text-brand-muted hover:text-brand disabled:opacity-45 transition-colors k-press"
          >
            -15s
          </button>

          <button
            type="button"
            onClick={handlePrimaryPlay}
            className="min-h-[44px] col-span-2 flex items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-xs font-bold uppercase tracking-widest text-background transition-opacity hover:opacity-90 k-press"
          >
            {snapshot.isActive && snapshot.isRunning ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                Pausar
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                {snapshot.isActive ? 'Reanudar' : 'Iniciar'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => adjustCurrentPhaseSeconds(15)}
            disabled={!snapshot.isActive}
            className="min-h-[44px] rounded-xl border border-stoneborder bg-background py-2.5 text-xs font-medium tabular-nums text-brand-muted hover:text-brand disabled:opacity-45 transition-colors k-press"
          >
            +15s
          </button>
        </div>

        {snapshot.isActive && (
          <div className="w-full space-y-2 k-pop-in">
            <div className="w-full grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={resetTimer}
                className="min-h-[40px] flex items-center justify-center gap-1 rounded-xl border border-stoneborder bg-background py-2 text-xs text-brand-muted hover:text-brand transition-colors k-press"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reiniciar
              </button>
              <button
                type="button"
                onClick={skipCurrentPhase}
                className="min-h-[40px] flex items-center justify-center gap-1 rounded-xl border border-stoneborder bg-elevated py-2 text-xs text-brand transition-colors k-press"
              >
                <FastForward className="h-3.5 w-3.5" />
                Saltar
              </button>
              <button
                type="button"
                onClick={stopTimer}
                className="min-h-[40px] flex items-center justify-center gap-1 rounded-xl border border-stoneborder bg-background py-2 text-xs text-brand-muted hover:text-brand transition-colors k-press"
              >
                <Square className="h-3 w-3 fill-current text-gothic" />
                Guardar
              </button>
            </div>

            {/* Cancel Running Interval with Double Confirmation */}
            {snapshot.kind === 'intervals' && (
              <div className="pt-0.5">
                {confirmCancelInterval ? (
                  <div className="rounded-xl border border-status-regress/50 bg-status-regress/15 p-3 space-y-2 k-pop-in">
                    <div className="flex items-center gap-2 text-status-regress">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-semibold text-brand">
                        ¿Seguro que deseas cancelar este intervalo?
                      </span>
                    </div>
                    <p className="text-[11px] text-brand-muted leading-tight">
                      El temporizador se detendrá y este intervalo no se registrará en la sesión del día.
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setConfirmCancelInterval(false)}
                        className="min-h-[38px] rounded-lg border border-stoneborder bg-background py-1.5 text-xs font-medium text-brand-muted hover:text-brand transition-colors k-press"
                      >
                        Continuar intervalo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          cancelTimer();
                          setConfirmCancelInterval(false);
                        }}
                        className="min-h-[38px] rounded-lg bg-gothic-crimson py-1.5 text-xs font-bold text-white shadow k-press"
                      >
                        Sí, cancelar ahora
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCancelInterval(true)}
                    className="w-full min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border border-status-regress/35 bg-status-regress/10 py-2 text-xs font-medium text-brand hover:border-status-regress/60 hover:bg-status-regress/15 transition-colors k-press"
                  >
                    <XCircle className="h-4 w-4 text-status-regress" />
                    <span>Cancelar intervalo en curso</span>
                  </button>
                )}
              </div>
            )}
            {/* Cancel Running Isometric with Double Confirmation */}
            {snapshot.kind === 'isometric' && (
              <div className="pt-0.5">
                {confirmCancelIsometric ? (
                  <div className="rounded-xl border border-status-regress/50 bg-status-regress/15 p-3 space-y-2 k-pop-in">
                    <div className="flex items-center gap-2 text-status-regress">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span className="text-xs font-semibold text-brand">
                        ¿Seguro que deseas cancelar esta isometría?
                      </span>
                    </div>
                    <p className="text-[11px] text-brand-muted leading-tight">
                      El temporizador se detendrá y esta isometría no se registrará en la sesión del día.
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setConfirmCancelIsometric(false)}
                        className="min-h-[38px] rounded-lg border border-stoneborder bg-background py-1.5 text-xs font-medium text-brand-muted hover:text-brand transition-colors k-press"
                      >
                        Continuar isometría
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          cancelTimer();
                          setConfirmCancelIsometric(false);
                        }}
                        className="min-h-[38px] rounded-lg bg-gothic-crimson py-1.5 text-xs font-bold text-white shadow k-press"
                      >
                        Sí, cancelar ahora
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCancelIsometric(true)}
                    className="w-full min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border border-status-regress/35 bg-status-regress/10 py-2 text-xs font-medium text-brand hover:border-status-regress/60 hover:bg-status-regress/15 transition-colors k-press"
                  >
                    <XCircle className="h-4 w-4 text-status-regress" />
                    <span>Cancelar isometría en curso</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Simple Mode Presets */}
      {labTab === 'rest' && (
        <div className="rounded-2xl border border-stoneborder bg-surface p-3.5 space-y-2.5 k-view-enter">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '60s', sec: 60 },
              { label: '90s', sec: 90 },
              { label: '2 min', sec: 120 },
              { label: '2:30', sec: 150 },
              { label: '3 min', sec: 180 },
              { label: '4 min', sec: 240 },
            ].map((p) => (
              <button
                key={p.sec}
                type="button"
                onClick={() => {
                  setCustomRestSec(p.sec);
                  startRestTimer(p.sec, `Descanso ${p.label}`);
                }}
                className="min-h-[40px] rounded-xl border border-stoneborder bg-background py-2 text-xs font-medium tabular-nums text-brand hover:border-gothic/60 transition-colors k-press"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <input
              type="number"
              inputMode="numeric"
              aria-label="Segundos personalizados"
              value={customRestSec || ''}
              onChange={(e) => setCustomRestSec(Math.max(5, parseInt(e.target.value, 10) || 0))}
              className="min-h-[42px] flex-1 min-w-0 rounded-xl border border-stoneborder bg-background px-3 py-2 text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
            />
            <button
              type="button"
              onClick={() => startRestTimer(customRestSec, `Descanso ${customRestSec}s`)}
              className="min-h-[42px] shrink-0 rounded-xl border border-gothic/50 bg-gothic/15 px-4 py-2 text-xs font-semibold text-brand transition-colors k-press"
            >
              Iniciar {formatMmSs(customRestSec)}
            </button>
          </div>
        </div>
      )}

      {labTab === 'intervals' && (
        <div className="rounded-2xl border border-stoneborder bg-surface p-3.5 space-y-2.5 k-view-enter">
          <div className="grid grid-cols-2 gap-2">
            {intervalPresets.map((pr) => (
              <div key={pr.id} className="relative group">
                <button
                  type="button"
                  onClick={() => {
                    setPrepSec(pr.prep);
                    setWorkSec(pr.work);
                    setIntervalRestSec(pr.rest);
                    setRounds(pr.rnd);
                    startIntervalTimer({
                      prepSeconds: pr.prep,
                      workSeconds: pr.work,
                      restSeconds: pr.rest,
                      rounds: pr.rnd,
                      label: pr.name,
                    });
                  }}
                  className="w-full min-h-[50px] rounded-xl border border-stoneborder bg-background p-2.5 text-left hover:border-gothic/60 transition-colors pr-9 k-press"
                >
                  <div className="text-xs font-semibold text-brand truncate">{pr.name}</div>
                  <div className="text-[11px] text-brand-muted tabular-nums">
                    {pr.work}s / {pr.rest}s × {pr.rnd}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingPreset(pr);
                  }}
                  title="Editar y guardar como predeterminado"
                  aria-label={`Editar preset ${pr.name}`}
                  className="absolute top-1/2 -translate-y-1/2 right-1 flex h-9 w-9 items-center justify-center rounded-lg text-brand-subtle hover:text-brand hover:bg-surface border border-transparent hover:border-stoneborder transition-colors k-press"
                >
                  <Sliders className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            <div>
              <label className="block text-[10px] sm:text-[11px] text-brand-muted mb-1 text-center">Prep (s)</label>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Segundos de preparación"
                value={prepSec === 0 ? '' : prepSec}
                placeholder="0"
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setPrepSec(val === '' ? 0 : Math.max(0, Math.min(120, parseInt(val, 10) || 0)));
                }}
                className="w-full min-h-[40px] rounded-xl border border-stoneborder bg-background px-1 py-1.5 text-center text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] sm:text-[11px] text-brand-muted mb-1 text-center">Trabajo (s)</label>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Segundos de trabajo"
                value={workSec === 0 ? '' : workSec}
                placeholder="45"
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setWorkSec(val === '' ? 0 : Math.max(3, Math.min(600, parseInt(val, 10) || 3)));
                }}
                onBlur={() => {
                  if (!workSec || workSec < 3) setWorkSec(45);
                }}
                className="w-full min-h-[40px] rounded-xl border border-stoneborder bg-background px-1 py-1.5 text-center text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] sm:text-[11px] text-brand-muted mb-1 text-center">Descanso (s)</label>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Segundos de descanso"
                value={intervalRestSec === 0 ? '' : intervalRestSec}
                placeholder="15"
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setIntervalRestSec(val === '' ? 0 : Math.max(0, Math.min(600, parseInt(val, 10) || 0)));
                }}
                className="w-full min-h-[40px] rounded-xl border border-stoneborder bg-background px-1 py-1.5 text-center text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] sm:text-[11px] text-brand-muted mb-1 text-center">Rondas</label>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Número de rondas"
                value={rounds === 0 ? '' : rounds}
                placeholder="8"
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setRounds(val === '' ? 0 : Math.max(1, Math.min(50, parseInt(val, 10) || 1)));
                }}
                onBlur={() => {
                  if (!rounds || rounds < 1) setRounds(8);
                }}
                className="w-full min-h-[40px] rounded-xl border border-stoneborder bg-background px-1 py-1.5 text-center text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-start gap-2 text-[11px] pt-0.5 text-brand-muted">
            <span className="shrink-0">Prep:</span>
            <div className="flex items-center gap-1.5">
              {[0, 3, 5, 10, 15].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPrepSec(s)}
                  className={`min-h-[36px] min-w-[36px] rounded-lg border px-2 py-1 tabular-nums transition-colors k-press ${
                    prepSec === s
                      ? 'border-gothic/60 bg-gothic/20 text-brand font-medium'
                      : 'border-stoneborder bg-background text-brand-muted hover:text-brand'
                  }`}
                >
                  {s}s
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {labTab === 'isometric' && (
        <div className="rounded-2xl border border-stoneborder bg-surface p-3.5 space-y-2.5 k-view-enter">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-brand-muted mb-1">Preparación (s)</label>
              <input
                type="number"
                inputMode="numeric"
                value={isoPrepSec}
                onChange={(e) => setIsoPrepSec(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full min-h-[40px] rounded-xl border border-stoneborder bg-background px-3 py-1.5 text-center text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-brand-muted mb-1">Sostén (s)</label>
              <input
                type="number"
                inputMode="numeric"
                value={isoHoldSec}
                onChange={(e) => setIsoHoldSec(Math.max(3, parseInt(e.target.value, 10) || 3))}
                className="w-full min-h-[40px] rounded-xl border border-stoneborder bg-background px-3 py-1.5 text-center text-[16px] tabular-nums text-brand focus:border-gothic focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[10, 15, 20, 30, 45].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setIsoHoldSec(sec);
                  startIsometricTimer({
                    prepSeconds: isoPrepSec,
                    holdSeconds: sec,
                    label: `Isometría ${sec}s`,
                  });
                }}
                className="min-h-[38px] rounded-xl border border-stoneborder bg-background py-1.5 text-xs tabular-nums text-brand hover:border-gothic/60 transition-colors k-press"
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================= TELEMETRÍA CARDÍACA EN VIVO & GASTO CALÓRICO ================= */}
      <HeartRateMonitorWidget />

      {/* ================= FRASE MOTIVADORA DEL DÍA ================= */}
      <div className="rounded-2xl border border-stoneborder bg-surface px-4 py-3.5 text-center space-y-1.5">
        <div className="flex items-center justify-center gap-2 text-xs font-medium tracking-normal text-gothic">
          <span>❖</span>
          <span className="font-gothic">Frase del Día</span>
          <span>❖</span>
        </div>
        <p className="font-gothic text-xs sm:text-sm text-brand leading-relaxed">
          {dailyQuote.text}
        </p>
      </div>

      {editingPreset && (
        <EditIntervalPresetModal
          preset={editingPreset}
          onClose={() => setEditingPreset(null)}
          onSave={handleSaveEditedPreset}
        />
      )}
    </div>
  );
}

function EditIntervalPresetModal({
  preset,
  onClose,
  onSave,
}: {
  preset: IntervalPresetItem;
  onClose: () => void;
  onSave: (updated: IntervalPresetItem) => void;
}) {
  const [name, setName] = useState(preset.name);
  const [prep, setPrep] = useState(preset.prep);
  const [work, setWork] = useState(preset.work);
  const [rest, setRest] = useState(preset.rest);
  const [rnd, setRnd] = useState(preset.rnd);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 p-0 pt-[var(--k-safe-top)] sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-[460px] max-h-[calc(100dvh-var(--k-safe-top)-1rem)] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border border-stoneborder bg-surface p-4 sm:p-5 space-y-4 k-sheet-enter pb-[calc(var(--k-safe-bottom)+0.75rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-gothic">
            <Sliders className="h-4 w-4" />
            <h3 className="font-gothic text-sm font-semibold text-brand">
              Editar Bloque Predeterminado
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de bloque"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted hover:text-brand transition-colors k-press"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-brand-muted mb-1">Nombre del bloque</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-stoneborder bg-background px-3 py-2 text-[16px] text-brand focus:border-gothic focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] text-brand-muted mb-1 text-center">Prep (s)</label>
              <input
                type="number"
                inputMode="numeric"
                value={prep}
                onChange={(e) =>
                  setPrep(Math.max(0, Math.min(120, parseInt(e.target.value, 10) || 0)))
                }
                className="w-full rounded-xl border border-stoneborder bg-background px-1 py-2 text-center text-[16px] tabular-nums text-brand"
              />
            </div>
            <div>
              <label className="block text-[11px] text-brand-muted mb-1 text-center">Trabajo (s)</label>
              <input
                type="number"
                inputMode="numeric"
                value={work}
                onChange={(e) =>
                  setWork(Math.max(3, Math.min(600, parseInt(e.target.value, 10) || 3)))
                }
                className="w-full rounded-xl border border-stoneborder bg-background px-1 py-2 text-center text-[16px] tabular-nums text-brand"
              />
            </div>
            <div>
              <label className="block text-[11px] text-brand-muted mb-1 text-center">Descanso (s)</label>
              <input
                type="number"
                inputMode="numeric"
                value={rest}
                onChange={(e) =>
                  setRest(Math.max(0, Math.min(600, parseInt(e.target.value, 10) || 0)))
                }
                className="w-full rounded-xl border border-stoneborder bg-background px-1 py-2 text-center text-[16px] tabular-nums text-brand"
              />
            </div>
            <div>
              <label className="block text-[11px] text-brand-muted mb-1 text-center">Rondas</label>
              <input
                type="number"
                inputMode="numeric"
                value={rnd}
                onChange={(e) =>
                  setRnd(Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)))
                }
                className="w-full rounded-xl border border-stoneborder bg-background px-1 py-2 text-center text-[16px] tabular-nums text-brand"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onSave({
              ...preset,
              name: name.trim() || preset.name,
              prep,
              work,
              rest,
              rnd,
            })
          }
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand py-3 text-xs font-bold uppercase tracking-wider text-background transition-opacity hover:opacity-90 k-press"
        >
          <Check className="h-4 w-4" />
          Guardar como Predeterminado
        </button>
      </div>
    </div>,
    document.body
  );
}
