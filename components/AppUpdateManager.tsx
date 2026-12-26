'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, Sparkles } from 'lucide-react';

const CLIENT_BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID || 'dev';
const UPDATE_CHECK_MIN_INTERVAL_MS = 30_000;
const RELOAD_GUARD_KEY = 'kairos_last_update_reload_ms';

function isRealDeployBuildId(id?: string | null): id is string {
  return Boolean(id && id !== 'dev' && id !== 'local');
}

// Shared module-level dedupe so multiple hook mounts never duplicate /api/version requests
let inFlightCheckPromise: Promise<{ updateFound: boolean; buildId: string | null }> | null = null;
let lastAutoCheckAtMs = 0;
let cachedRemoteBuildId: string | null = null;

export async function performInPlaceAppUpdate(targetBuildId?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  // Prevent reload storms if a stale cache triggers repeated updates within 15 seconds
  try {
    const lastReload = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
    if (Number.isFinite(lastReload) && Date.now() - lastReload < 15_000 && targetBuildId) {
      return;
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch {
    // Ignore sessionStorage errors
  }

  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(async (reg) => {
          try {
            await reg.update();
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          } catch {
            // Ignore
          }
        })
      );
    }

    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // Ignore cache cleanup errors
  }

  const stamp = targetBuildId || `${Date.now()}`;
  const url = new URL(window.location.href);
  url.searchParams.set('_kv', stamp);
  window.location.replace(url.toString());
}

async function fetchVersionShared(
  force = false
): Promise<{ updateFound: boolean; buildId: string | null }> {
  const now = Date.now();
  if (!force && now - lastAutoCheckAtMs < UPDATE_CHECK_MIN_INTERVAL_MS) {
    return {
      updateFound: Boolean(cachedRemoteBuildId),
      buildId: cachedRemoteBuildId,
    };
  }
  if (inFlightCheckPromise) {
    return inFlightCheckPromise;
  }

  lastAutoCheckAtMs = now;
  inFlightCheckPromise = (async () => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`/api/version?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
        signal: controller.signal,
      });
      if (!res.ok) return { updateFound: false, buildId: cachedRemoteBuildId };
      const data = (await res.json()) as { ok?: boolean; buildId?: string };
      const latest = data?.buildId;
      if (
        isRealDeployBuildId(latest) &&
        isRealDeployBuildId(CLIENT_BUILD_ID) &&
        latest !== CLIENT_BUILD_ID
      ) {
        cachedRemoteBuildId = latest;
        return { updateFound: true, buildId: latest };
      }
      return { updateFound: false, buildId: null };
    } catch {
      return { updateFound: false, buildId: cachedRemoteBuildId };
    } finally {
      clearTimeout(timeoutId);
      inFlightCheckPromise = null;
    }
  })();

  return inFlightCheckPromise;
}

export function useAppUpdateChecker(options?: { enableAutoPoll?: boolean }) {
  const enableAutoPoll = options?.enableAutoPoll ?? false;
  const [updateAvailable, setUpdateAvailable] = useState(Boolean(cachedRemoteBuildId));
  const [remoteBuildId, setRemoteBuildId] = useState<string | null>(cachedRemoteBuildId);
  const [checking, setChecking] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [justCheckedUpToDate, setJustCheckedUpToDate] = useState(false);

  // Clean cache-busting query param after reload so the Home Screen URL remains pristine
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.search.includes('_kv=')) {
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  const checkForUpdate = useCallback(async (manual = false): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (manual) setChecking(true);
    try {
      const result = await fetchVersionShared(manual);
      if (result.updateFound && result.buildId) {
        setRemoteBuildId(result.buildId);
        setUpdateAvailable(true);
        return true;
      }
      if (manual) {
        setJustCheckedUpToDate(true);
        setTimeout(() => setJustCheckedUpToDate(false), 2600);
      }
      return false;
    } finally {
      if (manual) setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!enableAutoPoll || typeof window === 'undefined') return;

    // Defer initial version check until browser is idle after first paint
    let cancelled = false;
    let idleId: number | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerInitial = () => {
      if (!cancelled) {
        void checkForUpdate(false);
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      idleId = win.requestIdleCallback(triggerInitial, { timeout: 4500 });
    } else {
      fallbackTimer = setTimeout(triggerInitial, 3500);
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    };

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    }, 300_000);

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) clearTimeout(fallbackTimer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkForUpdate, enableAutoPoll]);

  const applyUpdateNow = useCallback(async () => {
    setUpdating(true);
    await performInPlaceAppUpdate(remoteBuildId || undefined);
  }, [remoteBuildId]);

  return {
    updateAvailable,
    remoteBuildId,
    checking,
    updating,
    justCheckedUpToDate,
    checkForUpdate,
    applyUpdateNow,
  };
}

/**
 * Banner automático superior que aparece apenas tú despliegas una nueva versión,
 * permitiendo actualizar sin borrar el atajo de pantalla de inicio.
 */
export function AppUpdateBanner() {
  const { updateAvailable, updating, applyUpdateNow } = useAppUpdateChecker({
    enableAutoPoll: true,
  });

  if (!updateAvailable) return null;

  return (
    <div className="sticky top-0 z-50 mx-auto w-full md:max-w-[460px] bg-background/95 backdrop-blur-md px-3.5 pt-[calc(var(--k-safe-top)+0.5rem)] pb-2 border-b border-stoneborder/60">
      <div className="k-pop-in flex items-center justify-between gap-2.5 rounded-2xl border border-gothic/55 bg-surface px-3.5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 shrink-0 text-gothic" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-brand leading-tight truncate">
              Nueva versión disponible
            </p>
            <p className="text-[11px] text-brand-muted leading-tight">
              Actualiza al instante
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void applyUpdateNow()}
          disabled={updating}
          className="k-press shrink-0 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gothic px-3.5 text-xs font-bold text-background transition-colors duration-200 ease-kairos disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${updating ? 'animate-spin' : ''}`} />
          <span>{updating ? 'Cargando' : 'Actualizar'}</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Botón compacto para que el usuario pueda verificar o forzar la actualización de la app en cualquier momento.
 */
export function AppUpdateButton({ compact = false }: { compact?: boolean } = {}) {
  const {
    updateAvailable,
    checking,
    updating,
    justCheckedUpToDate,
    checkForUpdate,
    applyUpdateNow,
  } = useAppUpdateChecker();

  const handleClick = async () => {
    if (updateAvailable) {
      await applyUpdateNow();
      return;
    }
    const found = await checkForUpdate(true);
    if (found) {
      await applyUpdateNow();
    } else {
      // Si el usuario pulsa explícitamente actualizar y quiere refrescar caché del atajo PWA:
      await performInPlaceAppUpdate();
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={checking || updating}
      aria-label={
        updating
          ? 'Actualizando aplicación'
          : updateAvailable
            ? 'Nueva versión disponible, actualizar ahora'
            : 'Buscar actualizaciones de la aplicación'
      }
      title="Actualizar aplicación a la última versión sin eliminar el atajo de pantalla de inicio"
      className={`k-press relative shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors duration-200 ease-kairos ${
        compact ? 'h-9 w-9 p-0' : 'min-h-[38px] px-2.5 py-1.5'
      } ${
        updateAvailable
          ? 'border-gothic bg-gothic/20 text-brand'
          : 'border-stoneborder bg-surface text-brand-muted hover:border-gothic/50 hover:text-brand'
      }`}
    >
      {justCheckedUpToDate ? (
        <Check className="h-3.5 w-3.5 text-status-advance" />
      ) : (
        <RefreshCw
          className={`h-3.5 w-3.5 ${
            checking || updating ? 'animate-spin text-gothic' : updateAvailable ? 'text-gothic' : ''
          }`}
        />
      )}
      {compact && updateAvailable && !updating && (
        <span
          aria-hidden="true"
          className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-gothic"
        />
      )}
      {!compact && (
        <span className="whitespace-nowrap">
          {updating
            ? 'Actualizando...'
            : updateAvailable
              ? 'Actualizar'
              : 'Actualizar'}
        </span>
      )}
    </button>
  );
}
