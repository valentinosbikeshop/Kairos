'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalisthenicsSubType,
  CardioDiscipline,
  ExerciseCatalogItem,
  OutOfContextWordAnalysis,
  TrainingMode,
} from '@/types/kairos';
import { useKairos } from '@/lib/kairosContext';
import {
  getLastExerciseGhost,
  normalizeSearchText,
  smartSearchExercises,
} from '@/lib/exerciseDatabase';
import { MODE_META } from '@/lib/formatters';
import {
  detectOutOfContextExerciseWords,
  resolveExerciseIntelligently,
  synthesizeExerciseDeepProfile,
} from '@/lib/exerciseClassifierEngine';
import {
  ExerciseDeepProfileModal,
  ExerciseOutOfContextPromptModal,
} from '@/components/ExerciseIntelligenceModal';
import { AlertTriangle, Brain, Plus, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  blockId: string;
  mode: TrainingMode;
  defaultCardioDiscipline?: CardioDiscipline;
}

const CARDIO_LABELS: Record<CardioDiscipline, string> = {
  jumprope: 'Cuerda',
  running: 'Running',
  swimming: 'Natación',
  cycling: 'Bici / Remo',
};

const TARGET_MUSCLE_OPTIONS = [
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

function matchMuscleOption(rawMuscle?: string): string {
  if (!rawMuscle) return 'Pectoral';
  const norm = normalizeSearchText(rawMuscle);
  if (/abduct|gluteo medio/.test(norm)) return 'Abductores / Glúteo Medio';
  if (/aduct/.test(norm)) return 'Aductores';
  if (/isquio|femoral|nordic/.test(norm)) return 'Isquiosurales';
  if (/gluteo/.test(norm)) return 'Glúteos';
  if (/cuadricep|recto femoral/.test(norm)) return 'Cuádriceps';
  if (/pantorrilla|gemelo|soleo|gastrocnemio|tibial/.test(norm)) return 'Pantorrillas';
  if (/posterior/.test(norm)) return 'Deltoides Posterior';
  if (/deltoid|hombro/.test(norm)) return 'Deltoides Anterior / Lateral';
  if (/tricep/.test(norm)) return 'Tríceps';
  if (/bicep|braquial/.test(norm)) return 'Bíceps';
  if (/antebrazo|muneca|braquiorradial|agarre/.test(norm)) return 'Antebrazo / Agarre';
  if (/trapecio|romboid/.test(norm)) return 'Trapecio / Espalda Alta';
  if (/lumbar|erector/.test(norm)) return 'Lumbares / Erectores';
  if (/dorsal|espalda/.test(norm)) return 'Espalda / Dorsal';
  if (/pectoral|pecho/.test(norm)) return 'Pectoral';
  if (/abdom|core|oblicuo/.test(norm)) return 'Abdomen / Core';
  if (/cardio|metabolico/.test(norm)) return 'Cardiovascular / Full Body';
  return rawMuscle;
}

export function ExercisePickerModal({
  isOpen,
  onClose,
  blockId,
  mode,
  defaultCardioDiscipline,
}: ExercisePickerModalProps) {
  const { catalog, sessions, addExerciseToBlock, createAndAddCustomExercise } = useKairos();

  const [query, setQuery] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState<CardioDiscipline | undefined>(
    defaultCardioDiscipline
  );
  const [customCalisthenicsType, setCustomCalisthenicsType] =
    useState<CalisthenicsSubType>('dynamic');
  const [showMuscleOverride, setShowMuscleOverride] = useState(false);
  const [customMuscleOverride, setCustomMuscleOverride] = useState<string>('');
  const [pendingOutOfContext, setPendingOutOfContext] = useState<{
    analysis: OutOfContextWordAnalysis;
    muscleGroup?: string;
  } | null>(null);
  const [inspectedExercise, setInspectedExercise] = useState<{
    name: string;
    mode: TrainingMode;
    catalogId?: string;
  } | null>(null);

  const matches = useMemo(
    () =>
      smartSearchExercises(
        catalog,
        mode,
        query,
        mode === 'cardio' ? selectedDiscipline : undefined
      ),
    [catalog, mode, query, selectedDiscipline]
  );

  const trimmedQuery = query.trim();
  const aiResolved = useMemo(
    () =>
      trimmedQuery.length >= 2 ? resolveExerciseIntelligently(trimmedQuery, mode, catalog) : null,
    [trimmedQuery, mode, catalog]
  );

  // Reset manual override whenever query changes
  useEffect(() => {
    setCustomMuscleOverride('');
    setShowMuscleOverride(false);
  }, [trimmedQuery]);

  // Escape key closes picker unless a nested child modal is open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (pendingOutOfContext) setPendingOutOfContext(null);
      else if (inspectedExercise) setInspectedExercise(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, pendingOutOfContext, inspectedExercise, onClose]);

  if (!isOpen) return null;

  const meta = MODE_META[mode];
  const qNorm = normalizeSearchText(trimmedQuery);
  const exactExists = matches.some((m) => normalizeSearchText(m.item.name) === qNorm);

  const activeMuscleSelection =
    customMuscleOverride || matchMuscleOption(aiResolved?.deepProfile.primaryMuscles[0] || aiResolved?.muscleGroup);

  const handleSelect = (item: ExerciseCatalogItem) => {
    addExerciseToBlock(blockId, item);
    setQuery('');
    onClose();
  };

  const executeCreateCustom = (finalName: string, customMuscle?: string) => {
    if (!finalName) return;
    const resolved = resolveExerciseIntelligently(finalName, mode, catalog);
    const chosenMuscle = customMuscle || customMuscleOverride || resolved.muscleGroup;
    createAndAddCustomExercise(blockId, finalName, mode, {
      muscleGroup: chosenMuscle,
      calisthenicsSubType: customCalisthenicsType,
      cardioDiscipline: selectedDiscipline ?? defaultCardioDiscipline ?? 'jumprope',
    });
    setPendingOutOfContext(null);
    setCustomMuscleOverride('');
    setShowMuscleOverride(false);
    setQuery('');
    onClose();
  };

  const handleCreateCustom = (customName?: string, customMuscle?: string) => {
    const finalName = (customName || trimmedQuery).trim();
    if (!finalName) return;
    const ooc = detectOutOfContextExerciseWords(finalName);
    if (ooc.hasSuspiciousWords) {
      setPendingOutOfContext({
        analysis: ooc,
        muscleGroup: customMuscle || customMuscleOverride || aiResolved?.muscleGroup,
      });
      return;
    }
    executeCreateCustom(finalName, customMuscle);
  };

  return (
    <div
      className="k-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md pt-[calc(var(--k-safe-top,0px)+0.75rem)]"
      onClick={onClose}
    >
      <div
        className="k-sheet-enter w-full md:max-w-[460px] h-[86dvh] max-h-[calc(100dvh-var(--k-safe-top,0px)-0.75rem)] flex flex-col rounded-t-3xl border-t border-x border-stoneborder bg-surface shadow-2xl pb-[calc(var(--k-safe-bottom,0px)+0.75rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-stoneborder px-4 py-3">
          <div>
            <span className="text-[11px] font-medium text-gothic">{meta.label}</span>
            <h3 className="font-gothic text-sm font-semibold text-brand">Elegir Ejercicio</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador"
            className="k-press min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted hover:text-brand"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="shrink-0 p-3.5 space-y-2.5 border-b border-stoneborder">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-subtle" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ej: Press militar, rompecabezas, serrucho..."
              autoFocus
              className="w-full rounded-xl border border-stoneborder bg-background py-2.5 pl-10 pr-10 text-[16px] text-brand placeholder-brand-subtle focus:border-gothic focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-brand-muted hover:text-brand"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {mode === 'cardio' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedDiscipline(undefined)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  !selectedDiscipline
                    ? 'border-gothic bg-gothic/15 text-brand'
                    : 'border-stoneborder bg-background text-brand-muted'
                }`}
              >
                Todos
              </button>
              {(['jumprope', 'running', 'swimming', 'cycling'] as CardioDiscipline[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDiscipline(d)}
                  className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                    selectedDiscipline === d
                      ? 'border-gothic bg-gothic/15 text-brand'
                      : 'border-stoneborder bg-background text-brand-muted'
                  }`}
                >
                  {CARDIO_LABELS[d]}
                </button>
              ))}
            </div>
          )}

          {trimmedQuery.length >= 2 && !exactExists && aiResolved && (
            <div className="rounded-xl border border-stoneborder bg-background p-2.5 space-y-2.5">
              {mode === 'calisthenics' && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setCustomCalisthenicsType('dynamic')}
                    className={`rounded-lg px-2.5 py-1 ${
                      customCalisthenicsType === 'dynamic'
                        ? 'bg-gothic/20 text-brand border border-gothic/40'
                        : 'text-brand-muted'
                    }`}
                  >
                    Dinámico
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomCalisthenicsType('isometric')}
                    className={`rounded-lg px-2.5 py-1 ${
                      customCalisthenicsType === 'isometric'
                        ? 'bg-gothic/20 text-brand border border-gothic/40'
                        : 'text-brand-muted'
                    }`}
                  >
                    Isométrico
                  </button>
                </div>
              )}

              {aiResolved.outOfContextAnalysis.hasSuspiciousWords && (
                <div className="flex items-start gap-2 rounded-lg border border-mode-strength/40 bg-mode-strength/10 p-2 text-[11px] text-brand">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-mode-strength mt-0.5" />
                  <div>
                    <span className="font-semibold">Palabras extra detectadas: </span>
                    {aiResolved.outOfContextAnalysis.suspiciousWords.map((w) => `«${w}»`).join(', ')}. Al añadirlo podrás confirmar si fue intencional.
                  </div>
                </div>
              )}

              {aiResolved.isCanonicalMatch ? (
                <div className="rounded-xl border border-gothic/40 bg-gothic/10 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-gothic flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      Catálogo oficial: {aiResolved.canonicalName}
                    </span>
                    <span className="text-[10px] tabular-nums text-brand-muted">
                      {aiResolved.confidence}%
                    </span>
                  </div>
                  <div className="space-y-1 text-[10px] text-brand-muted">
                    <p>
                      Principal:{' '}
                      <strong className="text-brand">
                        {aiResolved.deepProfile.primaryMuscles.join(', ')}
                      </strong>
                    </p>
                    <p>
                      Secundarios:{' '}
                      <span className="text-brand">
                        {aiResolved.deepProfile.secondaryMuscles.slice(0, 2).join(', ')}
                      </span>{' '}
                      · Equipo: <strong className="text-brand">{aiResolved.deepProfile.equipmentType}</strong>{' '}
                      · SFR: <strong className="text-status-advance">{aiResolved.deepProfile.sfrScore}/10</strong>
                    </p>
                  </div>
                  <div className="flex gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const item = catalog.find((c) => c.id === aiResolved.canonicalCatalogId);
                        if (item) {
                          handleSelect(item);
                        } else {
                          handleCreateCustom(aiResolved.canonicalName, aiResolved.muscleGroup);
                        }
                      }}
                      className="k-press min-h-[40px] flex-1 rounded-lg bg-gothic py-1.5 px-2 text-xs font-bold text-background uppercase tracking-wider hover:opacity-90"
                    >
                      Usar Oficial
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateCustom(trimmedQuery)}
                      className="k-press min-h-[40px] flex-1 rounded-lg border border-stoneborder bg-surface py-1.5 px-2 text-[11px] font-medium text-brand hover:border-gothic/50"
                    >
                      Crear &quot;{trimmedQuery}&quot;
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="space-y-1 text-[10px] text-brand-muted">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="flex items-center gap-1 min-w-0 truncate">
                        <Sparkles className="h-3 w-3 shrink-0 text-gothic" />
                        <span className="truncate">
                          Principal:{' '}
                          <strong className="text-brand">
                            {customMuscleOverride ||
                              aiResolved.deepProfile.primaryMuscles[0] ||
                              aiResolved.muscleGroup}
                          </strong>
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMuscleOverride((v) => !v)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-md border border-stoneborder bg-elevated px-2 py-0.5 text-[10px] font-semibold text-brand hover:border-gothic/50"
                      >
                        <SlidersHorizontal className="h-2.5 w-2.5" />
                        Ajustar
                      </button>
                    </div>
                    <p>
                      Secundarios:{' '}
                      <span className="text-brand">
                        {aiResolved.deepProfile.secondaryMuscles.slice(0, 2).join(', ')}
                      </span>{' '}
                      · Patrón:{' '}
                      <span className="text-brand">{aiResolved.deepProfile.movementPattern}</span> ·{' '}
                      Equipo: <strong className="text-brand">{aiResolved.deepProfile.equipmentType}</strong>
                    </p>
                    <p className="text-[10px] text-brand-subtle">
                      Clasificación local instantánea (si Gemini está activo en servidor se refina al crear).
                    </p>
                  </div>

                  {showMuscleOverride && (
                    <div className="space-y-1 pt-0.5">
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
                        Grupo muscular objetivo
                      </label>
                      <select
                        value={activeMuscleSelection}
                        onChange={(e) => setCustomMuscleOverride(e.target.value)}
                        className="w-full rounded-lg border border-stoneborder bg-surface px-2.5 py-2 text-xs text-brand focus:border-gothic focus:outline-none"
                      >
                        {TARGET_MUSCLE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleCreateCustom(
                        trimmedQuery,
                        customMuscleOverride || aiResolved.muscleGroup
                      )
                    }
                    className="k-press min-h-[44px] w-full flex items-center justify-center gap-1.5 rounded-xl border border-gothic/45 bg-gothic/15 py-2 px-3 text-xs font-semibold text-brand hover:bg-gothic/20"
                  >
                    <Plus className="h-3.5 w-3.5 text-gothic" />
                    Añadir &quot;{trimmedQuery}&quot;
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean Results List */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y divide-y divide-stoneborder/60 px-4 py-1">
          {matches.map(({ item, matchedAlias }) => {
            const ghost = getLastExerciseGhost(sessions, item.id, item.name);
            const prof =
              item.deepProfile || synthesizeExerciseDeepProfile(item.name, item.mode, item.id);
            return (
              <div
                key={item.id}
                className="w-full py-2.5 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="min-w-0 flex-1 text-left space-y-0.5 hover:opacity-90"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-brand">{item.name}</span>
                    {matchedAlias && (
                      <span className="rounded-md bg-elevated px-1.5 py-0.5 text-[10px] text-gothic">
                        “{matchedAlias}”
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand-muted">
                    {item.muscleGroup} · <span className="text-brand">{prof.mechanicType}</span> · SNC{' '}
                    {prof.cnsFatigueIndex}/10 · SFR {prof.sfrScore}/10
                    {ghost ? ` · Última: ${ghost.summaryLine}` : ''}
                  </p>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setInspectedExercise({
                        name: item.name,
                        mode: item.mode,
                        catalogId: item.id,
                      })
                    }
                    title="Ver ficha biomecánica profunda"
                    aria-label={`Ver biomecánica de ${item.name}`}
                    className="k-press min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-stoneborder bg-background text-brand-muted hover:border-gothic/50 hover:text-brand"
                  >
                    <Brain className="h-3.5 w-3.5 text-gothic" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    aria-label={`Añadir ${item.name}`}
                    className="k-press min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-gothic/35 bg-gothic/15 text-gothic hover:bg-gothic/25"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {matches.length === 0 && (
            <div className="py-12 px-4 text-center space-y-2">
              <Search className="h-6 w-6 text-brand-subtle opacity-40 mx-auto" />
              <p className="text-xs font-semibold text-brand">
                {trimmedQuery
                  ? `Sin coincidencias directas para «${trimmedQuery}»`
                  : 'Escribe para buscar o añadir ejercicios'}
              </p>
              <p className="text-[11px] text-brand-muted max-w-xs mx-auto leading-relaxed">
                {trimmedQuery
                  ? 'Puedes añadirlo como ejercicio personalizado arriba y ajustar su grupo muscular objetivo.'
                  : 'Filtra por nombre o variante para ver la biblioteca completa.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Out-of-Context Verification Prompt Modal */}
      <ExerciseOutOfContextPromptModal
        isOpen={Boolean(pendingOutOfContext)}
        analysis={pendingOutOfContext?.analysis ?? null}
        onConfirmClean={(cleanedName) =>
          executeCreateCustom(cleanedName, pendingOutOfContext?.muscleGroup)
        }
        onConfirmIntentional={(originalName) =>
          executeCreateCustom(originalName, pendingOutOfContext?.muscleGroup)
        }
        onCancel={() => setPendingOutOfContext(null)}
      />

      {/* Deep Biomechanical Profile Inspection Modal */}
      <ExerciseDeepProfileModal
        isOpen={Boolean(inspectedExercise)}
        onClose={() => setInspectedExercise(null)}
        exerciseName={inspectedExercise?.name || ''}
        mode={inspectedExercise?.mode}
        catalogId={inspectedExercise?.catalogId}
      />
    </div>
  );
}
