'use client';

import React, { useEffect, useState } from 'react';
import { WorkoutExercise } from '@/types/kairos';
import { resolveExerciseIntelligently } from '@/lib/exerciseClassifierEngine';
import { Check, Sparkles, X } from 'lucide-react';

export interface CalibratedExerciseUpdate {
  exerciseId: string;
  catalogId: string;
  name: string;
  muscleGroup: string;
}

interface PostWorkoutAiCalibrationModalProps {
  isOpen: boolean;
  uncalibratedExercises: WorkoutExercise[];
  onConfirm: (calibrations: CalibratedExerciseUpdate[]) => void;
  onCancel: () => void;
}

const MUSCLE_GROUP_OPTIONS = [
  'Pectoral',
  'Espalda / Dorsal',
  'Trapecio / Espalda Alta',
  'Deltoides Anterior / Lateral',
  'Deltoides Posterior',
  'Tríceps',
  'Bíceps',
  'Antebrazo / Agarre',
  'Cuádriceps',
  'Isquiosurales',
  'Glúteos',
  'Abductores / Glúteo Medio',
  'Aductores',
  'Pantorrillas',
  'Abdomen / Core',
  'Lumbares / Erectores',
  'Cardiovascular / Full Body',
];

function buildInitialDecisions(uncalibratedExercises: WorkoutExercise[]) {
  const init: Record<
    string,
    {
      catalogId: string;
      name: string;
      muscleGroup: string;
      isLinkedToCanonical: boolean;
    }
  > = {};

  for (const ex of uncalibratedExercises) {
    const resolved = resolveExerciseIntelligently(ex.name, ex.mode);
    init[ex.id] = {
      catalogId: resolved.canonicalCatalogId,
      name: resolved.isCanonicalMatch ? resolved.canonicalName : ex.name,
      muscleGroup: resolved.muscleGroup,
      isLinkedToCanonical: resolved.isCanonicalMatch,
    };
  }
  return init;
}

export function PostWorkoutAiCalibrationModal({
  isOpen,
  uncalibratedExercises,
  onConfirm,
  onCancel,
}: PostWorkoutAiCalibrationModalProps) {
  const [decisions, setDecisions] = useState(() =>
    buildInitialDecisions(uncalibratedExercises)
  );

  // Re-sync decisions if a different list of uncalibrated exercises is passed in
  useEffect(() => {
    setDecisions(buildInitialDecisions(uncalibratedExercises));
  }, [uncalibratedExercises]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onCancel]);

  if (!isOpen || uncalibratedExercises.length === 0) return null;

  const handleApply = () => {
    const updates: CalibratedExerciseUpdate[] = uncalibratedExercises.map((ex) => {
      const dec = decisions[ex.id];
      if (dec) {
        return {
          exerciseId: ex.id,
          catalogId: dec.catalogId,
          name: dec.name,
          muscleGroup: dec.muscleGroup,
        };
      }
      return {
        exerciseId: ex.id,
        catalogId: ex.catalogId,
        name: ex.name,
        muscleGroup: ex.muscleGroup,
      };
    });

    onConfirm(updates);
  };

  return (
    <div
      className="k-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md pt-[calc(var(--k-safe-top,0px)+0.75rem)]"
      onClick={onCancel}
    >
      <div
        className="k-sheet-enter relative flex h-[88dvh] max-h-[calc(100dvh-var(--k-safe-top,0px)-0.75rem)] w-full md:max-w-[460px] flex-col rounded-t-3xl border-t border-x border-stoneborder bg-surface px-4 pt-4 pb-[calc(var(--k-safe-bottom,0px)+0.75rem)] shadow-2xl text-brand"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between border-b border-stoneborder pb-3">
          <div className="space-y-1 min-w-0 pr-2">
            <div className="flex items-center gap-1.5 text-gothic">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="font-gothic text-xs font-bold tracking-widest uppercase">
                Calibración de Ejercicios
              </span>
            </div>
            <h3 className="text-base font-semibold text-brand">
              Confirma los nuevos ejercicios
            </h3>
            <p className="text-[11px] text-brand-muted">
              Para que tu análisis de progreso, 1RM y volumen por grupo muscular sea exacto.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar calibración"
            className="k-press min-h-[40px] min-w-[40px] shrink-0 flex items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted hover:text-brand"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* List of exercises to calibrate */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y py-3 space-y-3.5">
          {uncalibratedExercises.map((ex) => {
            const resolved = resolveExerciseIntelligently(ex.name, ex.mode);
            const currentDec = decisions[ex.id];
            const confidencePct = Math.min(100, Math.max(0, Math.round(resolved.confidence)));
            const selectOptions = MUSCLE_GROUP_OPTIONS.includes(
              currentDec?.muscleGroup || resolved.muscleGroup
            )
              ? MUSCLE_GROUP_OPTIONS
              : [currentDec?.muscleGroup || resolved.muscleGroup, ...MUSCLE_GROUP_OPTIONS];

            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-stoneborder bg-elevated p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] text-brand-subtle uppercase tracking-wider">
                      Ejercicio ingresado:
                    </span>
                    <h4 className="truncate text-sm font-bold text-brand">{ex.name}</h4>
                  </div>
                  <span className="shrink-0 rounded-lg bg-gothic/15 border border-gothic/40 px-2 py-0.5 text-[10px] font-mono tabular-nums text-gothic">
                    {confidencePct}%
                  </span>
                </div>

                {/* Muscle summary */}
                <div className="text-[10px] text-brand-muted space-y-0.5">
                  <p>
                    Principal:{' '}
                    <strong className="text-brand">
                      {resolved.deepProfile.primaryMuscles.join(', ')}
                    </strong>
                  </p>
                  <p>
                    Secundarios:{' '}
                    <span className="text-brand">
                      {resolved.deepProfile.secondaryMuscles.slice(0, 3).join(', ')}
                    </span>
                  </p>
                  <p>
                    Origen:{' '}
                    <span className="font-semibold text-brand">
                      {resolved.isCanonicalMatch ? 'Catálogo Oficial' : 'Clasificación Local'}
                    </span>
                  </p>
                </div>

                {/* Recommendation Banner */}
                {resolved.isCanonicalMatch && (
                  <div className="rounded-xl border border-gothic/40 bg-gothic/10 p-2.5 space-y-1">
                    <span className="text-[11px] font-medium text-brand">
                      Coincidencia con catálogo oficial:
                    </span>
                    <p className="text-xs font-bold text-gothic">{resolved.canonicalName}</p>
                    <p className="text-[10px] text-brand-muted">
                      Grupo muscular: <strong className="text-brand">{resolved.muscleGroup}</strong>
                    </p>

                    <div className="pt-1.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDecisions((prev) => ({
                            ...prev,
                            [ex.id]: {
                              catalogId: resolved.canonicalCatalogId,
                              name: resolved.canonicalName,
                              muscleGroup: resolved.muscleGroup,
                              isLinkedToCanonical: true,
                            },
                          }))
                        }
                        className={`k-press min-h-[38px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors duration-200 ease-kairos ${
                          currentDec?.isLinkedToCanonical
                            ? 'bg-gothic text-background'
                            : 'border border-stoneborder bg-background text-brand-muted hover:text-brand'
                        }`}
                      >
                        Vincular a catálogo
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setDecisions((prev) => ({
                            ...prev,
                            [ex.id]: {
                              ...prev[ex.id],
                              name: ex.name,
                              isLinkedToCanonical: false,
                            },
                          }))
                        }
                        className={`k-press min-h-[38px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors duration-200 ease-kairos ${
                          !currentDec?.isLinkedToCanonical
                            ? 'bg-brand text-background'
                            : 'border border-stoneborder bg-background text-brand-muted hover:text-brand'
                        }`}
                      >
                        Mantener nombre exacto
                      </button>
                    </div>
                  </div>
                )}

                {/* Muscle Group Selection / Confirmation */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-[11px] text-brand-muted">
                    Grupo muscular objetivo para análisis de fatiga:
                  </label>
                  <select
                    value={currentDec?.muscleGroup || resolved.muscleGroup}
                    onChange={(e) =>
                      setDecisions((prev) => ({
                        ...prev,
                        [ex.id]: {
                          ...prev[ex.id],
                          muscleGroup: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-xl border border-stoneborder bg-background px-3 py-2 text-xs text-brand focus:border-gothic focus:outline-none"
                  >
                    {selectOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Actions */}
        <div className="shrink-0 pt-3 border-t border-stoneborder space-y-2">
          <button
            type="button"
            onClick={handleApply}
            className="k-press min-h-[46px] w-full flex items-center justify-center gap-2 rounded-xl bg-gothic py-3 text-xs font-bold text-background uppercase tracking-wider transition-opacity duration-200 hover:opacity-95"
          >
            <Check className="h-4 w-4" />
            <span>Confirmar y Ver Reporte de Impacto</span>
          </button>
        </div>
      </div>
    </div>
  );
}
