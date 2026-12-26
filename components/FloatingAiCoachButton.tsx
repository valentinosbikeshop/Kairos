'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useKairos } from '@/lib/kairosContext';
import { useTimerEngine } from '@/components/TimerEngine';
import { useHeartRateTelemetry } from '@/components/HeartRateMonitorWidget';
import { ArrowLeftRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';

// Dynamic import keeps AiCoachModal + aiChatEngine (~64KB) out of the initial `/` bundle
const AiCoachModal = dynamic(
  () => import('@/components/AiCoachModal').then((m) => m.AiCoachModal),
  { ssr: false }
);

function readCssPxVar(name: string, fallback: number): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function measureSafeBounds(): {
  safeTop: number;
  safeBottom: number;
  navH: number;
  minBottom: number;
  maxBottom: number;
} {
  const safeTop = readCssPxVar('--k-safe-top', 0);
  const safeBottom = readCssPxVar('--k-safe-bottom', 0);
  const navH = readCssPxVar('--k-nav-h', 54) || 54;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const minBottom = navH + safeBottom + 10;
  const maxBottom = Math.max(minBottom + 40, vh - safeTop - 60);
  return { safeTop, safeBottom, navH, minBottom, maxBottom };
}

export function FloatingAiCoachButton() {
  const { activeTab } = useKairos();
  const { snapshot: timerSnapshot } = useTimerEngine();
  const { deviceConnected } = useHeartRateTelemetry();

  const [isOpen, setIsOpen] = useState(false);
  const [dockSide, setDockSide] = useState<'left' | 'right'>('right');
  const [isTucked, setIsTucked] = useState(false);
  const [customBottomPx, setCustomBottomPx] = useState<number | null>(null);

  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startPosRef = useRef<{ x: number; y: number; baseBottom: number; minBottom: number; maxBottom: number }>({
    x: 0,
    y: 0,
    baseBottom: 64,
    minBottom: 64,
    maxBottom: 600,
  });
  const startTimeRef = useRef<number>(0);
  const hasMovedRef = useRef<boolean>(false);
  const pointerHandledRef = useRef<boolean>(false);
  const mouseCleanupRef = useRef<(() => void) | null>(null);

  const floatingTimerVisible =
    activeTab !== 'timer' &&
    (timerSnapshot.isActive || Boolean(timerSnapshot.lastAutoSavedNotice));

  // Extra lift ONLY when an actual floating HUD bar is visible above the bottom nav
  // Sized for 36px HUD controls + badge clearance without touching HUD progress bar
  const hudLiftPx = useMemo(() => {
    if (floatingTimerVisible && deviceConnected) return 154;
    if (floatingTimerVisible) return 84;
    if (deviceConnected) return 72;
    return 0;
  }, [floatingTimerVisible, deviceConnected]);

  const clampBottomToViewport = useCallback((rawPx: number) => {
    const { minBottom, maxBottom } = measureSafeBounds();
    return Math.round(Math.max(minBottom, Math.min(maxBottom, rawPx)));
  }, []);

  useEffect(() => {
    try {
      const savedSide = localStorage.getItem('kairos_ai_dock_side');
      if (savedSide === 'left' || savedSide === 'right') {
        setDockSide(savedSide);
      }
      const savedBottom = localStorage.getItem('kairos_ai_bottom_px');
      if (savedBottom) {
        const parsed = Number(savedBottom);
        if (Number.isFinite(parsed) && parsed >= 64 && parsed <= 640) {
          setCustomBottomPx(clampBottomToViewport(parsed));
        }
      }
    } catch {
      // Ignore storage failures
    }

    const onResize = () => {
      setCustomBottomPx((prev) => (prev === null ? null : clampBottomToViewport(prev)));
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      mouseCleanupRef.current?.();
      mouseCleanupRef.current = null;
    };
  }, [clampBottomToViewport]);

  const getCurrentRenderedBottomPx = () => {
    if (customBottomPx !== null) return clampBottomToViewport(customBottomPx);
    const { minBottom } = measureSafeBounds();
    return minBottom + hudLiftPx;
  };

  const beginDrag = (clientX: number, clientY: number) => {
    const bounds = measureSafeBounds();
    startPosRef.current = {
      x: clientX,
      y: clientY,
      baseBottom: getCurrentRenderedBottomPx(),
      minBottom: bounds.minBottom,
      maxBottom: bounds.maxBottom,
    };
    startTimeRef.current = Date.now();
    hasMovedRef.current = false;
    pointerHandledRef.current = false;
    dragOffsetRef.current = { x: 0, y: 0 };
    setIsDragging(true);
  };

  const updateDrag = (clientX: number, clientY: number) => {
    const rawDx = clientX - startPosRef.current.x;
    const rawDy = clientY - startPosRef.current.y;
    if (Math.hypot(rawDx, rawDy) > 7) {
      hasMovedRef.current = true;
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 402;
    const minDx = dockSide === 'right' ? -(vw - 68) : -12;
    const maxDx = dockSide === 'right' ? 12 : vw - 68;
    const clampedDx = Math.max(minDx, Math.min(maxDx, rawDx));

    // Convert bottom bounds to dy bounds (moving up = negative dy = larger bottom)
    const minDy = -(startPosRef.current.maxBottom - startPosRef.current.baseBottom);
    const maxDy = startPosRef.current.baseBottom - startPosRef.current.minBottom;
    const clampedDy = Math.max(minDy, Math.min(maxDy, rawDy));

    dragOffsetRef.current = { x: clampedDx, y: clampedDy };
    setDragOffset({ x: clampedDx, y: clampedDy });
  };

  const finishDrag = (clientX?: number) => {
    setIsDragging(false);
    pointerHandledRef.current = true;
    const { x: dx, y: dy } = dragOffsetRef.current;
    const duration = Date.now() - startTimeRef.current;
    dragOffsetRef.current = { x: 0, y: 0 };
    setDragOffset({ x: 0, y: 0 });

    if (!hasMovedRef.current || (Math.hypot(dx, dy) < 10 && duration < 280)) {
      if (isTucked) {
        setIsTucked(false);
      } else {
        setIsOpen(true);
      }
      return;
    }

    const nextBottom = clampBottomToViewport(startPosRef.current.baseBottom - dy);
    setCustomBottomPx(nextBottom);
    try {
      localStorage.setItem('kairos_ai_bottom_px', String(nextBottom));
    } catch {
      // Ignore
    }

    let nextSide = dockSide;
    if (typeof window !== 'undefined' && typeof clientX === 'number') {
      nextSide = clientX < window.innerWidth / 2 ? 'left' : 'right';
    } else if (dockSide === 'right' && dx < -45) {
      nextSide = 'left';
    } else if (dockSide === 'left' && dx > 45) {
      nextSide = 'right';
    }

    setDockSide(nextSide);
    try {
      localStorage.setItem('kairos_ai_dock_side', nextSide);
    } catch {
      // Ignore
    }

    if (typeof window !== 'undefined' && typeof clientX === 'number') {
      if (clientX <= 18 || clientX >= window.innerWidth - 18) {
        setIsTucked(true);
      } else {
        setIsTucked(false);
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    beginDrag(t.clientX, t.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    updateDrag(t.clientX, t.clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    finishDrag(t?.clientX);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    mouseCleanupRef.current?.();
    beginDrag(e.clientX, e.clientY);

    const onMouseMove = (moveEvent: MouseEvent) => {
      updateDrag(moveEvent.clientX, moveEvent.clientY);
    };
    const onMouseUp = (upEvent: MouseEvent) => {
      mouseCleanupRef.current?.();
      mouseCleanupRef.current = null;
      finishDrag(upEvent.clientX);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    mouseCleanupRef.current = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  };

  const toggleDockSide = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextSide = dockSide === 'right' ? 'left' : 'right';
    setDockSide(nextSide);
    setCustomBottomPx(null);
    try {
      localStorage.setItem('kairos_ai_dock_side', nextSide);
      localStorage.removeItem('kairos_ai_bottom_px');
    } catch {
      // Ignore
    }
  };

  const contextHint = useMemo(() => {
    if (activeTab === 'workout') return 'workout' as const;
    if (activeTab === 'timer') return 'timer' as const;
    if (activeTab === 'history') return 'history' as const;
    return 'general' as const;
  }, [activeTab]);

  // GPU-only positioning: anchor resting slot at --k-fab-bottom and lift via translate3d
  const restingBottomStyle =
    customBottomPx !== null
      ? `${customBottomPx}px`
      : 'var(--k-fab-bottom, calc(var(--k-nav-h, 54px) + var(--k-safe-bottom, 0px) + 0.625rem))';
  const idleYOffset = customBottomPx !== null ? 0 : -hudLiftPx;

  return (
    <>
      {/* 2D Movable + Safe-Area-Bounded Floating AI Coach Button (strictly below modals z-50..120) */}
      <div
        className={`fixed z-[45] select-none touch-none ${
          dockSide === 'right'
            ? isTucked
              ? 'right-0'
              : 'right-3 md:right-[calc(50%-230px+12px)]'
            : isTucked
              ? 'left-0'
              : 'left-3 md:left-[calc(50%-230px+12px)]'
        }`}
        style={{
          bottom: restingBottomStyle,
          transform: isDragging
            ? `translate3d(${dragOffset.x}px, ${idleYOffset + dragOffset.y}px, 0)`
            : `translate3d(0, ${idleYOffset}px, 0)`,
          transition: isDragging
            ? 'none'
            : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
      >
        {isTucked ? (
          <button
            type="button"
            onClick={(e) => {
              if (e.detail === 0 || !pointerHandledRef.current) {
                setIsTucked(false);
              }
              pointerHandledRef.current = false;
            }}
            title="Expandir botón KAIROS IA"
            aria-label="Expandir asistente de IA KAIROS"
            className={`k-press flex min-h-[44px] items-center gap-1 border border-gothic/70 bg-elevated/95 py-2 px-2 text-gothic shadow-lg backdrop-blur-xl ${
              dockSide === 'right' ? 'rounded-l-2xl border-r-0' : 'rounded-r-2xl border-l-0'
            }`}
          >
            {dockSide === 'right' ? (
              <ChevronLeft className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <Sparkles className="h-4 w-4 text-gothic" />
          </button>
        ) : (
          <div className="relative group">
            <button
              type="button"
              onClick={(e) => {
                if (e.detail === 0 || (!pointerHandledRef.current && !hasMovedRef.current)) {
                  setIsOpen(true);
                }
                pointerHandledRef.current = false;
              }}
              title="Asistente KAIROS AI · Arrastra libremente a cualquier altura o esquina"
              aria-label="Abrir asistente de IA KAIROS"
              className="k-press group relative flex h-11 w-11 items-center justify-center rounded-full border border-gothic/70 bg-elevated/95 text-gothic shadow-md backdrop-blur-xl hover:scale-105 hover:border-gothic transition-transform duration-200 ease-kairos cursor-grab active:cursor-grabbing"
            >
              <span className="absolute -inset-0.5 rounded-full bg-gothic/15 opacity-45 blur-sm group-hover:opacity-80 transition-opacity duration-200 pointer-events-none" />

              <div className="relative flex items-center justify-center pointer-events-none">
                <Sparkles className="h-4 w-4 text-gothic" />
                <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-brand text-[8px] font-black text-background shadow-sm">
                  IA
                </span>
              </div>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={toggleDockSide}
              title="Cambiar de lado / Posición inteligente automática"
              aria-label="Cambiar lado del botón de IA"
              className={`absolute -top-1.5 ${
                dockSide === 'right' ? '-left-2' : '-right-2'
              } opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 flex h-5 w-5 items-center justify-center rounded-full border border-stoneborder bg-surface text-brand-muted hover:text-brand shadow-sm`}
            >
              <ArrowLeftRight className="h-2.5 w-2.5" />
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setIsTucked(true);
              }}
              title="Ocultar en el borde"
              aria-label="Ocultar botón IA en el borde"
              className={`absolute -bottom-1.5 ${
                dockSide === 'right' ? '-left-2' : '-right-2'
              } opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 flex h-5 w-5 items-center justify-center rounded-full border border-stoneborder bg-surface text-[10px] text-brand-muted hover:text-brand shadow-sm`}
            >
              {dockSide === 'right' ? '›' : '‹'}
            </button>
          </div>
        )}
      </div>

      {isOpen && (
        <AiCoachModal isOpen={isOpen} onClose={() => setIsOpen(false)} contextHint={contextHint} />
      )}
    </>
  );
}
