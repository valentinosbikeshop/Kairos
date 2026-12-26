'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SessionImpactReport } from '@/types/kairos';
import { formatHhMmSs, formatMmSs } from '@/lib/formatters';
import { Check, Timer, X } from 'lucide-react';

interface ImpactReportModalProps {
  report: SessionImpactReport | null;
  onClose: () => void;
  onGoToAnalytics: () => void;
}

export function ImpactReportModal({
  report,
  onClose,
  onGoToAnalytics,
}: ImpactReportModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!report) return;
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
  }, [report, onClose]);

  if (!report || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 pt-[var(--k-safe-top)] sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-[460px] max-h-[calc(100dvh-var(--k-safe-top)-1.5rem)] flex flex-col rounded-t-3xl sm:rounded-3xl border border-stoneborder bg-surface shadow-2xl k-sheet-enter overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-stoneborder p-4 sm:p-5">
          <div className="min-w-0 pr-2">
            <span className="text-[11px] text-gothic">❖ Sesión Guardada</span>
            <h2 className="font-gothic text-lg font-semibold text-brand mt-0.5 truncate">
              {report.session.title}
            </h2>
            <p className="text-xs text-brand-muted tabular-nums mt-0.5">
              Duración: {formatHhMmSs(report.session.durationSeconds)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar resumen"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted hover:text-brand transition-colors k-press"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Calm Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-stoneborder bg-background/70 p-3.5">
              <span className="text-xs text-brand-muted block">Series cumplidas</span>
              <span className="mt-1 block font-gothic text-xl font-semibold tabular-nums text-brand">
                {report.totalEffectiveSets}
              </span>
            </div>

            <div className="rounded-2xl border border-stoneborder bg-background/70 p-3.5">
              <span className="text-xs text-brand-muted block">Mejoras logradas</span>
              <span className="mt-1 block font-gothic text-xl font-semibold tabular-nums text-gothic">
                {report.advances.length}
              </span>
            </div>
          </div>

          {(() => {
            const workTimers = (report.session.timerLogs ?? []).filter((t) => t.kind !== 'rest');
            if (workTimers.length === 0) return null;
            return (
              <div className="flex items-center justify-between rounded-xl border border-stoneborder bg-background/60 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-brand-muted">
                  <Timer className="h-3.5 w-3.5 text-gothic" />
                  <span>Intervalos e isometrías</span>
                </div>
                <span className="tabular-nums text-brand">
                  {workTimers.length} · {formatMmSs(report.totalLoggedTimerSeconds)}
                </span>
              </div>
            );
          })()}

          {report.advances.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-gothic text-xs uppercase tracking-wider text-gothic">
                Avances de Hoy
              </h3>
              {report.advances.map((ev) => (
                <div
                  key={ev.catalogId}
                  className="flex items-center justify-between rounded-xl border border-stoneborder bg-background/70 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-brand">{ev.exerciseName}</span>
                  <span className="tabular-nums text-gothic">{ev.latestValueFormatted}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="grid grid-cols-2 gap-2.5 border-t border-stoneborder p-4 pb-[calc(var(--k-safe-bottom)+0.75rem)]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-stoneborder bg-background py-2.5 text-xs font-medium text-brand-muted hover:text-brand transition-colors k-press"
          >
            Continuar
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToAnalytics();
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5 text-xs font-bold uppercase tracking-wider text-background transition-opacity hover:opacity-90 k-press"
          >
            <Check className="h-3.5 w-3.5" />
            Ver Evolución
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
