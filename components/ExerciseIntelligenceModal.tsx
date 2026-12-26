'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Check,
  Clock,
  Cpu,
  Edit3,
  Flame,
  Info,
  Layers,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  ExerciseDeepProfile,
  OutOfContextWordAnalysis,
  TrainingMode,
} from '@/types/kairos';
import { synthesizeExerciseDeepProfile } from '@/lib/exerciseClassifierEngine';

interface ExerciseOutOfContextPromptModalProps {
  isOpen: boolean;
  analysis: OutOfContextWordAnalysis | null;
  onConfirmClean: (cleanedName: string) => void;
  onConfirmIntentional: (originalName: string) => void;
  onCancel: () => void;
}

export function ExerciseOutOfContextPromptModal({
  isOpen,
  analysis,
  onConfirmClean,
  onConfirmIntentional,
  onCancel,
}: ExerciseOutOfContextPromptModalProps) {
  const [editableCleanName, setEditableCleanName] = useState('');

  useEffect(() => {
    if (analysis) {
      setEditableCleanName(analysis.suggestedCleanName || analysis.originalInput);
    }
  }, [analysis]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onCancel]);

  if (!isOpen || !analysis) return null;

  return (
    <div
      className="k-backdrop-enter fixed inset-0 z-[95] flex items-center justify-center bg-black/75 px-3 pt-[calc(var(--k-safe-top,0px)+0.75rem)] pb-[calc(var(--k-safe-bottom,0px)+0.75rem)] backdrop-blur-md"
      onClick={(e) => {
        e.stopPropagation();
        onCancel();
      }}
    >
      <div
        className="k-pop-in w-full max-w-md max-h-[calc(100dvh-var(--k-safe-top,0px)-var(--k-safe-bottom,0px)-1.5rem)] flex flex-col overflow-hidden rounded-2xl border border-mode-strength/45 bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between border-b border-stoneborder bg-mode-strength/10 px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-mode-strength/45 bg-mode-strength/15 text-mode-strength">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-mode-strength">
                Filtro Contextual KAIROS
              </span>
              <h3 className="font-gothic text-sm font-bold text-brand leading-tight">
                ¿Palabras fuera del ejercicio?
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="k-press min-h-[40px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl text-brand-muted hover:bg-elevated hover:text-brand"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y space-y-3.5 p-4">
          <p className="text-xs leading-relaxed text-brand-muted">
            Al analizar <span className="font-semibold text-brand">«{analysis.originalInput}»</span>,
            se detectaron {analysis.suspiciousWords.length === 1 ? 'una palabra que parece no pertenecer' : 'palabras que parecen no pertenecer'} al contexto biomecánico habitual:
          </p>

          {/* Suspicious words pills */}
          <div className="rounded-xl border border-status-regress/35 bg-status-regress/10 p-3">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-status-regress">
              {analysis.suspiciousWords.length === 1
                ? 'Palabra detectada fuera de contexto:'
                : 'Palabras detectadas fuera de contexto:'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {analysis.suspiciousWords.map((word, idx) => (
                <span
                  key={`${word}_${idx}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-status-regress/45 bg-status-regress/15 px-2.5 py-1 font-mono text-xs font-bold text-brand"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-status-regress" />
                  {word}
                </span>
              ))}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-brand-muted">
            ¿Incluiste {analysis.suspiciousWords.length === 1 ? 'esta palabra' : 'estas palabras'}{' '}
            <strong className="text-brand">con querer</strong> o fue un{' '}
            <strong className="text-brand">error</strong>? Puedes corregir el nombre abajo:
          </p>

          {/* Editable Clean Name */}
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-status-advance">
              Nombre limpio sugerido (editable)
            </label>
            <input
              type="text"
              value={editableCleanName}
              onChange={(e) => setEditableCleanName(e.target.value)}
              className="w-full rounded-xl border border-status-advance/45 bg-background px-3.5 py-2.5 text-sm font-semibold text-brand focus:border-status-advance focus:outline-none"
              placeholder="Nombre correcto del ejercicio..."
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                onConfirmClean(
                  editableCleanName.trim() || analysis.suggestedCleanName || analysis.originalInput
                )
              }
              className="k-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-status-advance px-4 py-3 text-xs font-bold uppercase tracking-wider text-background shadow-md transition-opacity duration-200 hover:opacity-90"
            >
              <Check className="h-4 w-4" />
              Corregir y usar «{editableCleanName.trim() || analysis.suggestedCleanName}»
            </button>

            <button
              type="button"
              onClick={() => onConfirmIntentional(analysis.originalInput)}
              className="k-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-stoneborder bg-elevated px-4 py-2.5 text-xs font-semibold text-brand transition-colors duration-200 hover:border-mode-strength/50"
            >
              <Sparkles className="h-3.5 w-3.5 text-mode-strength" />
              Mantener «{analysis.originalInput}» tal cual
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ExerciseDeepProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  exerciseName: string;
  mode?: TrainingMode;
  catalogId?: string;
  deepProfile?: ExerciseDeepProfile;
  isResearching?: boolean;
  onTriggerResearch?: () => void;
  onSaveProfile?: (updated: ExerciseDeepProfile) => void;
  aiNotice?: string | null;
}

export function ExerciseDeepProfileModal({
  isOpen,
  onClose,
  exerciseName,
  mode = 'hypertrophy',
  catalogId,
  deepProfile,
  isResearching = false,
  onTriggerResearch,
  onSaveProfile,
  aiNotice,
}: ExerciseDeepProfileModalProps) {
  const [isEditingMuscles, setIsEditingMuscles] = useState(false);
  const [primaryDraft, setPrimaryDraft] = useState('');
  const [secondaryDraft, setSecondaryDraft] = useState('');

  const profile: ExerciseDeepProfile =
    deepProfile ?? synthesizeExerciseDeepProfile(exerciseName, mode, catalogId);

  useEffect(() => {
    if (isOpen) {
      setIsEditingMuscles(false);
      setPrimaryDraft(profile.primaryMuscles.join(', '));
      setSecondaryDraft(profile.secondaryMuscles.join(', '));
    }
  }, [isOpen, exerciseName, profile.primaryMuscles, profile.secondaryMuscles]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isVerifiedByGemini =
    profile.researchSource === 'ai_deep_research' && Boolean(profile.isAiResearched);

  const stressColor =
    profile.jointStress.level === 'Alto'
      ? 'text-status-regress border-status-regress/40 bg-status-regress/15'
      : profile.jointStress.level === 'Moderado'
        ? 'text-mode-strength border-mode-strength/40 bg-mode-strength/15'
        : 'text-status-advance border-status-advance/40 bg-status-advance/15';

  const handleSaveMuscles = () => {
    if (!onSaveProfile) return;
    const nextPrimary = primaryDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nextSecondary = secondaryDraft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (nextPrimary.length === 0) return;

    onSaveProfile({
      ...profile,
      primaryMuscles: nextPrimary,
      secondaryMuscles: nextSecondary.length > 0 ? nextSecondary : profile.secondaryMuscles,
    });
    setIsEditingMuscles(false);
  };

  return (
    <div
      className="k-backdrop-enter fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/75 px-0 sm:px-4 pt-[calc(var(--k-safe-top,0px)+0.75rem)] sm:pb-[calc(var(--k-safe-bottom,0px)+0.75rem)] backdrop-blur-md"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="k-sheet-enter flex max-h-[calc(100dvh-var(--k-safe-top,0px)-0.75rem)] sm:max-h-[calc(100dvh-var(--k-safe-top,0px)-var(--k-safe-bottom,0px)-1.5rem)] w-full md:max-w-[460px] sm:max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border-t sm:border border-stoneborder bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between border-b border-stoneborder bg-elevated px-4 py-3.5">
          <div className="min-w-0 pr-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-md border border-gothic/40 bg-gothic/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gothic">
                <Brain className="h-3 w-3" />
                Biomecánica KAIROS
              </span>
              {isVerifiedByGemini ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-status-advance/40 bg-status-advance/15 px-2 py-0.5 text-[10px] font-semibold text-status-advance">
                  <Sparkles className="h-2.5 w-2.5" />
                  Verificado con Gemini IA
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-stoneborder bg-background px-2 py-0.5 text-[10px] font-semibold text-brand-muted">
                  Clasificación Local
                </span>
              )}
            </div>
            <h3 className="mt-1 truncate font-gothic text-base font-bold text-brand">
              {exerciseName}
            </h3>
            <p className="text-[11px] text-brand-muted">
              Patrón: <span className="text-brand">{profile.movementPattern}</span> · Mecánica:{' '}
              <span className="text-brand">{profile.mechanicType}</span> · Implemento:{' '}
              <span className="text-brand">{profile.equipmentType}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="k-press min-h-[40px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted transition-colors duration-200 hover:text-brand"
            aria-label="Cerrar ficha biomecánica"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain touch-pan-y p-4">
          {isResearching && (
            <div className="flex items-center gap-3 rounded-xl border border-mode-strength/40 bg-mode-strength/10 px-4 py-3 text-xs text-brand">
              <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-mode-strength" />
              <div>
                <p className="font-bold">Analizando biomecánica...</p>
                <p className="text-[11px] text-brand-muted">
                  Evaluando reclutamiento motor, sinergistas, perfil de resistencia y curva de fatiga.
                </p>
              </div>
            </div>
          )}

          {aiNotice && !isResearching && (
            <div className="rounded-xl border border-stoneborder bg-elevated px-3.5 py-2.5 text-[11px] leading-relaxed text-brand-muted">
              {aiNotice}
            </div>
          )}

          {profile.variantAnalysisNote && (
            <div className="rounded-xl border border-gothic/35 bg-gothic/10 p-3.5 text-xs text-brand">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gothic">
                <Sparkles className="h-3.5 w-3.5" />
                Análisis de Variante / Agarre Activo
              </div>
              <p className="leading-relaxed text-brand">{profile.variantAnalysisNote}</p>
            </div>
          )}

          {/* 1. Mapa Anatómico de Reclutamiento Muscular */}
          <div className="space-y-3 rounded-xl border border-stoneborder bg-background p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
                <Target className="h-4 w-4 text-gothic" />
                Anatomía Funcional y Reclutamiento
              </div>
              {onSaveProfile && (
                <button
                  type="button"
                  onClick={() => setIsEditingMuscles((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stoneborder bg-elevated px-2.5 py-1 text-[10px] font-semibold text-brand-muted hover:text-brand"
                >
                  <Edit3 className="h-3 w-3" />
                  {isEditingMuscles ? 'Cancelar' : 'Ajustar'}
                </button>
              )}
            </div>

            {isEditingMuscles && onSaveProfile ? (
              <div className="space-y-2.5 rounded-xl border border-gothic/35 bg-surface p-3">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
                    Músculos principales (separados por coma)
                  </label>
                  <input
                    type="text"
                    value={primaryDraft}
                    onChange={(e) => setPrimaryDraft(e.target.value)}
                    className="w-full rounded-lg border border-stoneborder bg-background px-3 py-2 text-xs text-brand focus:border-gothic focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
                    Músculos secundarios / sinergistas (separados por coma)
                  </label>
                  <input
                    type="text"
                    value={secondaryDraft}
                    onChange={(e) => setSecondaryDraft(e.target.value)}
                    className="w-full rounded-lg border border-stoneborder bg-background px-3 py-2 text-xs text-brand focus:border-gothic focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveMuscles}
                  className="min-h-[38px] w-full rounded-lg bg-gothic px-3 py-1.5 text-xs font-bold text-background hover:opacity-90"
                >
                  Guardar músculos objetivo
                </button>
              </div>
            ) : (
              <>
                {/* Primary Agonists */}
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-status-regress">
                    Músculos Principales (Agonistas · 100% Estímulo Directo)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.primaryMuscles.map((m) => (
                      <span
                        key={m}
                        className="rounded-lg border border-gothic/45 bg-gothic/15 px-2.5 py-1 text-xs font-bold text-brand"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Secondary Necessary Synergists */}
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-mode-strength">
                    Músculos Secundarios (Sinergistas · ~50% Carga Asociada)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.secondaryMuscles.map((m) => (
                      <span
                        key={m}
                        className="rounded-lg border border-mode-strength/35 bg-mode-strength/10 px-2.5 py-1 text-xs font-medium text-brand"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Stabilizers */}
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-mode-cardio">
                    Músculos Estabilizadores
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.stabilizerMuscles.map((m) => (
                      <span
                        key={m}
                        className="rounded-lg border border-mode-cardio/35 bg-mode-cardio/10 px-2.5 py-1 text-[11px] text-brand-muted"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 2. Índices de Fatiga, SNC y SFR */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* SFR */}
            <div className="rounded-xl border border-stoneborder bg-background p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-status-advance">
                <span>Estímulo/Fatiga</span>
                <Zap className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold tabular-nums text-brand">
                  {profile.sfrScore}
                </span>
                <span className="text-xs text-brand-muted">/ 10</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-status-advance"
                  style={{ width: `${profile.sfrScore * 10}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-brand-muted">
                {profile.sfrScore >= 9
                  ? 'Alta eficiencia hipertrófica con bajo costo sistémico.'
                  : profile.sfrScore >= 7
                    ? 'Buen balance entre tensión mecánica y fatiga.'
                    : 'Alta demanda sistémica; dosificar volumen.'}
              </p>
            </div>

            {/* CNS Fatigue */}
            <div className="rounded-xl border border-stoneborder bg-background p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-mode-strength">
                <span>Fatiga SNC</span>
                <Cpu className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold tabular-nums text-brand">
                  {profile.cnsFatigueIndex}
                </span>
                <span className="text-xs text-brand-muted">/ 10</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-mode-strength"
                  style={{ width: `${profile.cnsFatigueIndex * 10}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-brand-muted">
                Coeficiente:{' '}
                <strong className="text-brand">{profile.fatigueCoefficient.toFixed(2)}x</strong>
              </p>
            </div>

            {/* Local Muscular Fatigue */}
            <div className="rounded-xl border border-stoneborder bg-background p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-status-regress">
                <span>Fatiga Local</span>
                <Flame className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold tabular-nums text-brand">
                  {profile.localFatigueIndex}
                </span>
                <span className="text-xs text-brand-muted">/ 10</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-status-regress"
                  style={{ width: `${profile.localFatigueIndex * 10}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-brand-muted">
                Daño miofibrilar y demanda metabólica local.
              </p>
            </div>
          </div>

          {/* 3. Variables Biomecánicas & Recuperación */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-stoneborder bg-background p-3.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                <Layers className="h-3.5 w-3.5 text-gothic" />
                Perfil de Resistencia y Rango
              </div>
              <p className="mt-1.5 text-xs font-bold text-brand">{profile.resistanceProfile}</p>
              <p className="mt-1 text-[11px] text-brand-muted">
                Zona óptima:{' '}
                <span className="font-mono font-semibold text-brand">
                  {profile.optimalRepRange}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-stoneborder bg-background p-3.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                <Clock className="h-3.5 w-3.5 text-gothic" />
                Estrés Articular y Recuperación
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${stressColor}`}>
                  Estrés {profile.jointStress.level}
                </span>
                <span className="rounded-md border border-stoneborder bg-elevated px-2 py-0.5 font-mono text-[10px] font-semibold text-brand">
                  ~{profile.recoveryHours}h
                </span>
              </div>
              <p className="mt-1 text-[11px] text-brand-muted">
                Articulaciones: {profile.jointStress.joints.join(', ')}
              </p>
            </div>
          </div>

          {/* 4. Directiva Biomecánica */}
          <div className="rounded-xl border border-gothic/35 bg-gothic/10 p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gothic">
              <Info className="h-3.5 w-3.5" />
              Directiva Técnica y Biomecánica
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-brand">
              {profile.biomechanicalCue}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-t border-stoneborder bg-elevated px-4 pt-3 pb-[calc(var(--k-safe-bottom,0px)+0.75rem)] sm:pb-3">
          {onTriggerResearch ? (
            <button
              type="button"
              disabled={isResearching}
              onClick={onTriggerResearch}
              className="k-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-stoneborder bg-surface px-3 py-2 text-[11px] font-semibold text-brand transition-colors duration-200 hover:border-gothic/60 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isResearching ? 'animate-spin' : ''}`} />
              {isResearching ? 'Analizando...' : 'Recalibrar con IA'}
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="k-press min-h-[42px] rounded-xl bg-gothic px-4 py-2 text-xs font-bold uppercase tracking-wider text-background transition-opacity duration-200 hover:opacity-90"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
