'use client';

import React, { useEffect } from 'react';
import { useKairos } from '@/lib/kairosContext';
import { Clock, CheckCircle2, X, ArrowRight } from 'lucide-react';

export function SessionNotificationBanners() {
  const {
    sessionReminderBannerOpen,
    dismissSessionReminderBanner,
    sessionAutoSavedNotice,
    dismissSessionAutoSavedNotice,
    finishAndAnalyzeWorkout,
    setActiveTab,
  } = useKairos();

  useEffect(() => {
    if (!sessionAutoSavedNotice) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissSessionAutoSavedNotice();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sessionAutoSavedNotice, dismissSessionAutoSavedNotice]);

  if (!sessionReminderBannerOpen && !sessionAutoSavedNotice) {
    return null;
  }

  return (
    <>
      {/* 1. Modal / Alerta de Auto-Guardado a las 2h 15m */}
      {sessionAutoSavedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="autosave-title"
          onClick={dismissSessionAutoSavedNotice}
          className="k-backdrop-enter fixed inset-0 z-50 flex items-center justify-center p-4 pt-[calc(var(--k-safe-top)+1rem)] pb-[calc(var(--k-safe-bottom)+1rem)] bg-black/80"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="k-sheet-enter relative w-full max-w-[400px] max-h-[calc(100dvh-var(--k-safe-top)-var(--k-safe-bottom)-2rem)] overflow-y-auto overscroll-contain rounded-3xl border border-status-advance/45 bg-surface p-5 space-y-4"
          >
            <button
              type="button"
              onClick={dismissSessionAutoSavedNotice}
              aria-label="Cerrar aviso de auto-guardado"
              className="k-press absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-xl text-brand-subtle hover:text-brand hover:bg-elevated transition-colors duration-200 ease-kairos"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-9">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-status-advance/40 bg-status-advance/15 text-status-advance">
                <CheckCircle2 className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-status-advance tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-status-advance animate-pulse" />
                  Auto-guardado · 2h 15m
                </span>
                <h3
                  id="autosave-title"
                  className="font-gothic text-base font-bold text-brand tracking-wide truncate"
                >
                  Sesión Guardada
                </h3>
              </div>
            </div>

            <p className="text-xs text-brand-muted leading-relaxed">
              Han transcurrido <strong className="text-brand">2 horas y 15 minutos</strong>{' '}
              desde que añadiste tu primer ejercicio. Tu sesión{' '}
              <strong className="text-status-advance">«{sessionAutoSavedNotice.title}»</strong>{' '}
              ha sido guardada y analizada automáticamente para preservar tu progreso y fatiga acumulada.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  dismissSessionAutoSavedNotice();
                  setActiveTab('history');
                }}
                className="k-press flex-1 flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-stoneborder bg-elevated px-3 text-xs font-semibold text-brand hover:border-gothic/50 transition-colors duration-200 ease-kairos"
              >
                Ver en Historial
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={dismissSessionAutoSavedNotice}
                className="k-press flex-1 flex min-h-[42px] items-center justify-center rounded-xl bg-gothic px-3 text-xs font-bold text-background hover:opacity-95 transition-opacity duration-200 ease-kairos"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Banner Flotante de Recordatorio a la 1h 45m */}
      {sessionReminderBannerOpen && !sessionAutoSavedNotice && (
        <aside
          role="alert"
          aria-label="Recordatorio para guardar sesión"
          className="k-sheet-enter fixed bottom-[calc(var(--k-nav-h)+var(--k-safe-bottom)+0.75rem)] inset-x-3 z-40 mx-auto w-[calc(100%-1.5rem)] max-w-[436px] rounded-2xl border border-gothic/50 bg-surface p-3.5"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gothic/40 bg-gothic/15 text-gothic">
              <Clock className="h-4.5 w-4.5 stroke-[2.2]" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md border border-gothic/40 bg-gothic/15 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-gothic">
                  1h 45m activo
                </span>
                <span className="text-[11px] text-brand-muted">Recordatorio de sesión</span>
              </div>
              <h4 className="font-gothic text-sm font-bold text-brand mt-1 tracking-wide">
                ¿Deseas guardar tu sesión del día?
              </h4>
              <p className="text-[11.5px] text-brand-muted leading-snug mt-0.5">
                Han pasado 1h 45m desde tu primer ejercicio. Guarda tu sesión para registrar tu volumen y nivel de fatiga.{' '}
                <span className="text-gothic font-medium">
                  Auto-guardado a las 2h 15m.
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={dismissSessionReminderBanner}
              aria-label="Ocultar recordatorio"
              className="k-press flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-brand-subtle hover:text-brand hover:bg-elevated transition-colors duration-200 ease-kairos -mr-1 -mt-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-stoneborder/60">
            <button
              type="button"
              onClick={dismissSessionReminderBanner}
              className="k-press flex-1 min-h-[42px] rounded-xl border border-stoneborder bg-background px-3 text-xs font-semibold text-brand-muted hover:text-brand transition-colors duration-200 ease-kairos text-center"
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={() => {
                dismissSessionReminderBanner();
                finishAndAnalyzeWorkout();
              }}
              className="k-press flex-[1.35] flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-gothic px-3 text-xs font-bold text-background hover:opacity-95 transition-opacity duration-200 ease-kairos text-center"
            >
              <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
              Guardar sesión
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
