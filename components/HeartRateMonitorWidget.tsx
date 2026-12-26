'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import { createPortal } from 'react-dom';
import { useKairos } from '@/lib/kairosContext';
import { useTimerEngine } from '@/components/TimerEngine';
import { getProfileAge } from '@/lib/formatters';
import {
  calculateCardioZones,
  getZoneForHeartRate,
  calculateKeytelCaloriesPerMinute,
  parseBluetoothHeartRatePacket,
  CardioZone,
  CardioZoneNumber,
  CardioZonesProfile,
} from '@/lib/cardioTelemetry';
import {
  Flame,
  Heart,
  Bluetooth,
  X,
  AlertTriangle,
  RefreshCw,
  Watch,
  Sparkles,
  HelpCircle,
  Settings,
  Lightbulb,
  Zap,
  CheckCircle2,
} from 'lucide-react';

interface HeartRateMonitorWidgetProps {
  compact?: boolean;
  onBpmChange?: (bpm: number, zone: CardioZone) => void;
  onCaloriesUpdate?: (calories: number) => void;
}

type BrandTab = 'xiaomi' | 'huawei' | 'apple' | 'garmin' | 'samsung' | 'browser';

interface HeartRateTelemetryContextValue {
  deviceConnected: boolean;
  deviceName: string | null;
  detectedBrand: string | null;
  isConnecting: boolean;
  bleError: string | null;
  setBleError: (err: string | null) => void;
  scanMode: 'standard' | 'extended';
  setScanMode: (mode: 'standard' | 'extended') => void;
  bpm: number;
  accumulatedCalories: number;
  activeSeconds: number;
  zonesProfile: CardioZonesProfile;
  activeZone: CardioZone;
  instantKcalPerMin: number;
  pulseDurationSec: number;
  connectBluetoothHeartRate: (target?: 'standard' | 'huawei' | 'extended' | boolean) => Promise<void>;
  disconnectBluetooth: () => void;
  resetCalories: () => void;
  showIosModal: boolean;
  setShowIosModal: (show: boolean) => void;
  showNotFoundHelp: boolean;
  setShowNotFoundHelp: (show: boolean) => void;
}

const HeartRateTelemetryContext = createContext<HeartRateTelemetryContextValue | null>(null);

export function HeartRateTelemetryProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useKairos();

  const age = useMemo(() => (profile ? (getProfileAge(profile) ?? 25) : 25), [profile]);
  const weightKg = useMemo(() => profile?.weightKg ?? 75, [profile]);
  const sex = useMemo(() => profile?.sex ?? 'male', [profile]);

  const zonesProfile: CardioZonesProfile = useMemo(() => {
    return calculateCardioZones(profile ? profile : age, 60);
  }, [profile, age]);

  const [deviceConnected, setDeviceConnected] = useState(false);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [bleError, setBleError] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<'standard' | 'extended'>('standard');
  const [showIosModal, setShowIosModal] = useState(false);
  const [showNotFoundHelp, setShowNotFoundHelp] = useState(false);

  const [bpm, setBpm] = useState<number>(0);

  const [accumulatedCalories, setAccumulatedCalories] = useState<number>(0);
  const [activeSeconds, setActiveSeconds] = useState<number>(0);

  const bluetoothDeviceRef = useRef<any>(null);
  const gattServerRef = useRef<any>(null);
  const characteristicRef = useRef<any>(null);

  const detectedBrand = useMemo(() => {
    if (!deviceName) return null;
    const lower = deviceName.toLowerCase();
    if (
      lower.includes('huawei') ||
      lower.includes('honor') ||
      lower.includes('band 11') ||
      lower.includes('band 10') ||
      lower.includes('band 9') ||
      lower.includes('band 8') ||
      lower.includes('watch gt') ||
      lower.includes('fit')
    ) {
      if (lower.includes('11')) return 'Huawei Band 11';
      if (lower.includes('10')) return 'Huawei Band 10';
      if (lower.includes('9')) return 'Huawei Band 9';
      if (lower.includes('8')) return 'Huawei Band 8';
      return 'Huawei Smart Band';
    }
    if (
      lower.includes('xiaomi') ||
      lower.includes('mi ') ||
      lower.includes('redmi') ||
      lower.includes('smart band')
    ) {
      return 'Xiaomi / Redmi';
    }
    if (lower.includes('apple') || lower.includes('heartcast') || lower.includes('echo')) {
      return 'Apple Watch';
    }
    if (lower.includes('garmin')) return 'Garmin';
    if (lower.includes('polar')) return 'Polar';
    if (lower.includes('galaxy') || lower.includes('samsung')) return 'Samsung Galaxy';
    return 'Pulsómetro BLE';
  }, [deviceName]);

  const activeZone = useMemo(() => {
    return getZoneForHeartRate(bpm > 0 ? bpm : zonesProfile.restingHeartRate, zonesProfile);
  }, [bpm, zonesProfile]);

  const instantKcalPerMin = useMemo(() => {
    if (!deviceConnected || bpm <= 0) return 0;
    return calculateKeytelCaloriesPerMinute({
      heartRate: bpm,
      weightKg,
      age,
      sex,
    });
  }, [deviceConnected, bpm, weightKg, age, sex]);

  useEffect(() => {
    if (!deviceConnected || bpm <= 0) return;

    const interval = setInterval(() => {
      setActiveSeconds((prev) => prev + 1);
      setAccumulatedCalories((prev) => {
        const addedPerSecond = instantKcalPerMin / 60;
        return Math.round((prev + addedPerSecond) * 10) / 10;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [deviceConnected, bpm, instantKcalPerMin]);

  const onDisconnected = useCallback(() => {
    setDeviceConnected(false);
    setDeviceName(null);
    setBpm(0);
  }, []);

  const handleHeartRateCharacteristicValueChanged = useCallback((event: any) => {
    const value: DataView | undefined = event?.target?.value;
    if (!value) return;
    const packet = parseBluetoothHeartRatePacket(value);
    if (packet.bpm > 0) {
      setBpm(packet.bpm);
    }
  }, []);

  const cleanupBluetoothListeners = useCallback(() => {
    try {
      if (characteristicRef.current) {
        characteristicRef.current.removeEventListener(
          'characteristicvaluechanged',
          handleHeartRateCharacteristicValueChanged
        );
        characteristicRef.current = null;
      }
      if (bluetoothDeviceRef.current) {
        bluetoothDeviceRef.current.removeEventListener('gattserverdisconnected', onDisconnected);
        bluetoothDeviceRef.current = null;
      }
      if (gattServerRef.current && gattServerRef.current.connected) {
        gattServerRef.current.disconnect();
      }
      gattServerRef.current = null;
    } catch {
      // Ignore BLE teardown errors
    }
  }, [handleHeartRateCharacteristicValueChanged, onDisconnected]);

  useEffect(() => {
    return () => {
      cleanupBluetoothListeners();
    };
  }, [cleanupBluetoothListeners]);

  const connectBluetoothHeartRate = useCallback(
    async (_target: 'standard' | 'huawei' | 'extended' | boolean = 'standard') => {
      setBleError(null);
      setShowNotFoundHelp(false);

      if (typeof window === 'undefined' || !(navigator as any).bluetooth) {
        setShowIosModal(true);
        setBleError(
          'Web Bluetooth no está habilitado en este navegador de iOS (Apple restringe el acceso Bluetooth en la web).'
        );
        return;
      }

      try {
        setIsConnecting(true);
        cleanupBluetoothListeners();

        const commonOptionalServices = [
          'heart_rate',
          'battery_service',
          'device_information',
          0x180d,
          '0000180d-0000-1000-8000-00805f9b34fb',
          0x3802,
          '00003802-0000-1000-8000-00805f9b34fb',
          0xfe95,
          '0000fe95-0000-1000-8000-00805f9b34fb',
        ];

        // Escaneo universal de proximidad para cualquier reloj fitness o pulsómetro con GATT Heart Rate
        const scanConfig: any = {
          acceptAllDevices: true,
          optionalServices: commonOptionalServices,
        };

        const device = await (navigator as any).bluetooth.requestDevice(scanConfig);

        bluetoothDeviceRef.current = device;
        setDeviceName(device.name || 'Reloj Fitness');

        device.addEventListener('gattserverdisconnected', onDisconnected);

        const server = await device.gatt.connect();
        gattServerRef.current = server;

        let service: any;
        try {
          service = await server.getPrimaryService('heart_rate');
        } catch {
          try {
            service = await server.getPrimaryService('0000180d-0000-1000-8000-00805f9b34fb');
          } catch {
            try {
              service = await server.getPrimaryService(0x180d);
            } catch {
              try {
                const allServices = await server.getPrimaryServices();
                service = allServices.find((s: any) => {
                  const u = (s.uuid || '').toLowerCase();
                  return u.includes('180d') || u.includes('heart');
                });
              } catch {
                // fall through
              }
            }
          }
        }

        if (!service) {
          cleanupBluetoothListeners();
          throw new Error(
            'El dispositivo se vinculó, pero no está transmitiendo frecuencia cardíaca. En tu reloj o pulsera activa "Transmitir FC" o "Compartir frecuencia cardíaca" (o inicia una sesión de ejercicio).'
          );
        }

        let characteristic: any;
        try {
          characteristic = await service.getCharacteristic('heart_rate_measurement');
        } catch {
          try {
            characteristic = await service.getCharacteristic('00002a37-0000-1000-8000-00805f9b34fb');
          } catch {
            characteristic = await service.getCharacteristic(0x2a37);
          }
        }

        await characteristic.startNotifications();
        characteristicRef.current = characteristic;
        characteristic.addEventListener(
          'characteristicvaluechanged',
          handleHeartRateCharacteristicValueChanged
        );

        setDeviceConnected(true);
        setIsConnecting(false);
        setShowNotFoundHelp(false);
        setShowIosModal(false);
      } catch (err: any) {
        setIsConnecting(false);
        if (err?.name === 'NotFoundError') {
          setShowNotFoundHelp(true);
          return;
        }
        setBleError(
          `${err?.message || 'Error al conectar el pulsómetro'}. Tip: Verifica haber activado "Compartir FC" o "Transmitir FC" en tu reloj/app.`
        );
      }
    },
    [cleanupBluetoothListeners, handleHeartRateCharacteristicValueChanged, onDisconnected]
  );

  const disconnectBluetooth = useCallback(() => {
    cleanupBluetoothListeners();
    setDeviceConnected(false);
    setDeviceName(null);
    setBpm(0);
  }, [cleanupBluetoothListeners]);

  const resetCalories = useCallback(() => {
    setAccumulatedCalories(0);
    setActiveSeconds(0);
  }, []);

  const pulseDurationSec = useMemo(() => {
    if (!deviceConnected || bpm <= 0) return 0;
    return Math.max(0.3, Math.min(2.0, 60 / Math.max(40, bpm)));
  }, [deviceConnected, bpm]);

  const value = useMemo<HeartRateTelemetryContextValue>(
    () => ({
      deviceConnected,
      deviceName,
      detectedBrand,
      isConnecting,
      bleError,
      setBleError,
      scanMode,
      setScanMode,
      bpm,
      accumulatedCalories,
      activeSeconds,
      zonesProfile,
      activeZone,
      instantKcalPerMin,
      pulseDurationSec,
      connectBluetoothHeartRate,
      disconnectBluetooth,
      resetCalories,
      showIosModal,
      setShowIosModal,
      showNotFoundHelp,
      setShowNotFoundHelp,
    }),
    [
      deviceConnected,
      deviceName,
      detectedBrand,
      isConnecting,
      bleError,
      scanMode,
      bpm,
      accumulatedCalories,
      activeSeconds,
      zonesProfile,
      activeZone,
      instantKcalPerMin,
      pulseDurationSec,
      connectBluetoothHeartRate,
      disconnectBluetooth,
      resetCalories,
      showIosModal,
      showNotFoundHelp,
    ]
  );

  return (
    <HeartRateTelemetryContext.Provider value={value}>
      {children}
    </HeartRateTelemetryContext.Provider>
  );
}

export function useHeartRateTelemetry() {
  const ctx = useContext(HeartRateTelemetryContext);
  if (!ctx) {
    throw new Error('useHeartRateTelemetry debe usarse dentro de HeartRateTelemetryProvider');
  }
  return ctx;
}

/**
 * Barra flotante permanente (idéntica al HUD del temporizador) que permanece visible en
 * toda la app cuando el reloj del usuario está conectado exitosamente.
 * Muestra: Pulsaciones en vivo (BPM), Fase actual (1..5) y Calorías quemadas acumuladas.
 */
export function FloatingHeartRateHUD() {
  const {
    deviceConnected,
    deviceName,
    detectedBrand,
    bpm,
    activeZone,
    accumulatedCalories,
    instantKcalPerMin,
    pulseDurationSec,
  } = useHeartRateTelemetry();
  const { activeTab, setActiveTab } = useKairos();
  const { snapshot, isDrawerExpanded } = useTimerEngine();

  // Solo aparece permanentemente cuando el reloj está conectado activamente
  if (!deviceConnected) {
    return null;
  }

  // Si en una pestaña distinta a Timer hay además un temporizador corriendo o su toast activo,
  // apilamos la barra de pulsaciones justo encima del temporizador para que nunca se tapen.
  const timerHudVisible =
    activeTab !== 'timer' &&
    (snapshot.isActive || isDrawerExpanded || Boolean(snapshot.lastAutoSavedNotice));

  const bottomClass = timerHudVisible
    ? 'bottom-[calc(var(--k-nav-h)+var(--k-safe-bottom)+4.35rem)]'
    : 'bottom-[calc(var(--k-nav-h)+var(--k-safe-bottom)+0.5rem)]';

  return (
    <div
      className={`fixed inset-x-0 ${bottomClass} z-40 mx-auto w-full md:max-w-[460px] px-3 pointer-events-none transition-[bottom] duration-200`}
    >
      <div className="pointer-events-auto rounded-2xl border border-stoneborder bg-surface/95 shadow-2xl backdrop-blur-xl overflow-hidden k-pop-in">
        <div
          className="h-[2px] w-full transition-colors duration-300"
          style={{ backgroundColor: activeZone.accentHex }}
        />

        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('timer')}
            className="flex items-center gap-2 min-w-0 flex-1 text-left k-press"
            title="Ver panel completo de telemetría en Temporizador"
          >
            <Heart
              className="h-4 w-4 shrink-0 fill-status-regress/25 text-status-regress"
              style={{
                animation: `pulse ${pulseDurationSec}s ease-in-out infinite`,
              }}
            />
            <div className="flex items-baseline gap-1 shrink-0">
              <span className="font-mono text-base font-bold tabular-nums text-brand">
                {bpm}
              </span>
              <span className="text-[10px] font-mono text-brand-muted">BPM</span>
            </div>

            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${activeZone.badgeBg}`}
            >
              {activeZone.shortName}
            </span>

            <span className="truncate text-[11px] text-brand-muted">
              {activeZone.name.split('·')[1]?.trim() ||
                detectedBrand ||
                deviceName ||
                'En vivo'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-stoneborder/70">
            <Flame className="h-3.5 w-3.5 text-mode-strength fill-mode-strength/20" />
            <div className="text-right">
              <div className="font-mono text-sm font-bold tabular-nums text-brand leading-none">
                {accumulatedCalories.toFixed(0)}{' '}
                <span className="text-[10px] font-normal text-brand-muted">kcal</span>
              </div>
              <div className="font-mono text-[9px] tabular-nums text-mode-strength leading-tight">
                {instantKcalPerMin.toFixed(1)}/min
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeartRateMonitorWidget({
  onBpmChange,
  onCaloriesUpdate,
}: HeartRateMonitorWidgetProps) {
  const {
    deviceConnected,
    deviceName,
    detectedBrand,
    isConnecting,
    bleError,
    setBleError,
    bpm,
    accumulatedCalories,
    zonesProfile,
    activeZone,
    instantKcalPerMin,
    pulseDurationSec,
    connectBluetoothHeartRate,
    disconnectBluetooth,
    showIosModal,
    setShowIosModal,
    showNotFoundHelp,
    setShowNotFoundHelp,
  } = useHeartRateTelemetry();

  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [activeGuideTab, setActiveGuideTab] = useState<BrandTab>('huawei');
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!showIosModal && !showGuideModal) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIosModal(false);
        setShowGuideModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = orig;
      window.removeEventListener('keydown', onKey);
    };
  }, [showIosModal, showGuideModal, setShowIosModal]);

  useEffect(() => {
    if (onBpmChange) {
      onBpmChange(bpm, activeZone);
    }
  }, [bpm, activeZone, onBpmChange]);

  useEffect(() => {
    if (onCaloriesUpdate) {
      onCaloriesUpdate(accumulatedCalories);
    }
  }, [accumulatedCalories, onCaloriesUpdate]);

  return (
    <div className="rounded-3xl border border-stoneborder bg-surface p-3.5 sm:p-4 space-y-3.5">
      {/* Header bar: Title, Status badge, and Guide Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stoneborder bg-background text-status-regress shadow-sm">
            <Heart
              className="h-4 w-4 fill-status-regress/20 text-status-regress"
              style={{
                animation: `pulse ${pulseDurationSec}s ease-in-out infinite`,
              }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="font-gothic text-xs font-semibold uppercase tracking-wider text-brand">
                Telemetría Cardíaca
              </h2>
              {detectedBrand && (
                <span className="rounded bg-gothic/20 px-1 py-0.2 text-[9px] font-semibold text-gothic uppercase">
                  {detectedBrand}
                </span>
              )}
            </div>
            <p className="text-[10px] text-brand-muted truncate">
              Tanaka ({zonesProfile.maxHeartRate} bpm) · Keytel
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            aria-label="¿Cómo conectar mi reloj?"
            className="flex h-9 items-center gap-1 rounded-lg border border-stoneborder bg-background px-2.5 text-[11px] text-brand-muted hover:text-brand transition-colors k-press"
            title="¿Cómo conectar mi Xiaomi, Huawei o Apple Watch?"
          >
            <HelpCircle className="h-3.5 w-3.5 text-gothic" />
            <span className="hidden sm:inline">¿Cómo conectar?</span>
          </button>

          {deviceConnected ? (
            <button
              type="button"
              onClick={disconnectBluetooth}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-status-advance/50 bg-status-advance/15 px-3 text-xs font-medium text-brand hover:bg-status-advance/25 transition-colors k-press"
            >
              <span className="h-2 w-2 rounded-full bg-status-advance animate-ping" />
              <span className="truncate max-w-[110px]">{deviceName ?? 'Conectado'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => connectBluetoothHeartRate(true)}
              disabled={isConnecting}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-gothic/50 bg-gothic/15 px-3 text-xs font-semibold text-brand hover:bg-gothic/25 transition-colors shadow-sm k-press whitespace-nowrap"
              title="Vincular tu reloj fitness o pulsómetro con transmisión de frecuencia cardíaca activa"
            >
              {isConnecting ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-gothic" />
                  <span>Buscando...</span>
                </>
              ) : (
                <>
                  <Bluetooth className="h-3.5 w-3.5 text-gothic" />
                  <span>Vincular Reloj</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* 1. Alerta interactiva para iOS Safari (iPhone) */}
      {showIosModal &&
        mounted &&
        createPortal(
          <div
            onClick={() => setShowIosModal(false)}
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 p-0 pt-[var(--k-safe-top)] sm:p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full md:max-w-[460px] max-h-[calc(100dvh-var(--k-safe-top)-1.5rem)] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border border-stoneborder bg-surface p-4 sm:p-5 space-y-4 shadow-2xl k-sheet-enter pb-[calc(var(--k-safe-bottom)+0.75rem)]"
            >
              <div className="flex items-center justify-between border-b border-stoneborder/70 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-mode-strength/15 text-mode-strength border border-mode-strength/35">
                    <Bluetooth className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-gothic text-sm font-semibold tracking-wide text-brand">
                      Bluetooth en iPhone (iOS)
                    </h3>
                    <p className="text-[10px] text-brand-muted">
                      Políticas de seguridad del sistema operativo Apple
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar aviso de iOS"
                  onClick={() => setShowIosModal(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted hover:text-brand transition-colors k-press"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs leading-relaxed">
                <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                  <p className="font-semibold text-brand text-xs">
                    ¿Por qué no se abre el selector de Bluetooth en iPhone?
                  </p>
                  <p className="text-[11px] text-brand-muted leading-relaxed">
                    Por directiva de Apple, el sistema operativo iOS restringe la tecnología <strong>Web Bluetooth</strong> en todos los navegadores web móviles (Safari, Chrome o Edge para iOS). No existe una opción en los ajustes del iPhone para activarlo en la web.
                  </p>
                </div>

                <div className="rounded-2xl border border-mode-cardio/40 bg-mode-cardio/12 p-3.5 space-y-2">
                  <p className="font-semibold text-brand text-xs">
                    Plataformas con vinculación Bluetooth directa:
                  </p>
                  <ul className="text-[11px] text-brand-muted space-y-1.5 list-disc list-inside">
                    <li><strong>Teléfonos Android:</strong> Google Chrome, Microsoft Edge, Brave o Samsung Internet (Soporte nativo 100%).</li>
                    <li><strong>Computadoras PC o Mac:</strong> Google Chrome o Microsoft Edge.</li>
                  </ul>
                </div>

                <p className="text-[10px] text-brand-muted italic">
                  Nota: Todo tu historial, progresos y rutinas de KAIROS se mantienen 100% sincronizados en tu cuenta entre todos tus dispositivos.
                </p>
              </div>

              <div className="pt-2 border-t border-stoneborder/70 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowIosModal(false)}
                  className="min-h-[42px] rounded-xl bg-brand text-background font-bold px-5 py-2 text-xs uppercase tracking-wider hover:opacity-90 transition-opacity k-press"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 2. Dispositivo no encontrado o diálogo cancelado */}
      {showNotFoundHelp && (
        <div className="rounded-2xl border border-mode-cardio/45 bg-mode-cardio/12 p-3.5 space-y-2.5 k-pop-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-brand font-semibold text-xs">
              <Sparkles className="h-4 w-4 shrink-0 text-mode-cardio" />
              <span>¿No ves tu reloj en la lista de dispositivos?</span>
            </div>
            <button
              type="button"
              aria-label="Cerrar ayuda de conexión"
              onClick={() => setShowNotFoundHelp(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted hover:text-brand k-press"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="text-[11px] text-brand-muted leading-relaxed">
            Para que tu reloj o pulsera fitness aparezca en pantalla, debe tener la transmisión de frecuencia cardíaca activa:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl border border-stoneborder/60 bg-background/80 p-2.5 space-y-1">
              <p className="font-semibold text-brand">1. En tu reloj o pulsera:</p>
              <p className="text-brand-muted">
                Activa <strong>&quot;Transmitir FC&quot;</strong> o <strong>&quot;Compartir Frecuencia Cardíaca&quot;</strong> (en los Ajustes de FC o al iniciar un entrenamiento).
              </p>
            </div>
            <div className="rounded-xl border border-stoneborder/60 bg-background/80 p-2.5 space-y-1">
              <p className="font-semibold text-brand">2. En tu teléfono:</p>
              <p className="text-brand-muted">
                Cierra la app oficial de tu reloj (Salud de Huawei, Mi Fitness, Garmin Connect, etc.) de las apps recientes para que libere la antena Bluetooth.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowNotFoundHelp(false);
                void connectBluetoothHeartRate(true);
              }}
              className="flex-1 min-h-[38px] flex items-center justify-center gap-1.5 rounded-xl bg-mode-cardio/20 border border-mode-cardio/50 py-2 px-3 text-[11px] font-semibold text-brand hover:bg-mode-cardio/30 transition-colors shadow-sm k-press"
            >
              <RefreshCw className="h-3.5 w-3.5 text-mode-cardio" />
              <span>Reintentar Búsqueda</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNotFoundHelp(false);
                setShowGuideModal(true);
              }}
              className="min-h-[38px] rounded-xl border border-stoneborder bg-background py-2 px-3 text-[11px] text-brand-muted hover:text-brand hover:border-gothic/50 transition-colors k-press"
            >
              Ver Guía
            </button>
          </div>
        </div>
      )}

      {/* 3. BLE Error Banner Prominente (Arriba del pliegue) */}
      {bleError && (
        <div className="rounded-2xl border border-mode-strength/45 bg-mode-strength/12 p-3.5 space-y-2 text-xs k-pop-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-brand font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-mode-strength" />
              <span>Aviso de conexión Bluetooth</span>
            </div>
            <button
              type="button"
              aria-label="Cerrar error Bluetooth"
              onClick={() => setBleError(null)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted hover:text-brand k-press"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-brand-muted leading-relaxed">{bleError}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => connectBluetoothHeartRate(true)}
              className="min-h-[36px] rounded-xl bg-mode-strength/20 border border-mode-strength/45 px-3 py-1.5 text-[11px] font-semibold text-brand hover:bg-mode-strength/30 transition-colors k-press"
            >
              Reintentar Búsqueda
            </button>
            <button
              type="button"
              onClick={() => {
                setShowGuideModal(true);
              }}
              className="min-h-[36px] rounded-xl border border-stoneborder bg-background px-3 py-1.5 text-[11px] text-brand-muted hover:text-brand transition-colors k-press"
            >
              Ver Guía de Conexión
            </button>
          </div>
        </div>
      )}

      {/* Main Telemetry Display: BPM & Calories */}
      <div className="grid grid-cols-2 gap-3">
        {/* Heart Rate & Active Zone */}
        <div className="rounded-2xl border border-stoneborder bg-background p-3.5 flex flex-col justify-between space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-brand-muted">
              Pulsaciones
            </span>
            <span
              className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border ${
                deviceConnected && bpm > 0
                  ? activeZone.badgeBg
                  : 'border-stoneborder text-brand-muted bg-stoneborder/20'
              }`}
            >
              {deviceConnected && bpm > 0 ? activeZone.shortName : 'Sin Reloj'}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 pt-1">
            <span className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-brand tracking-tight">
              {deviceConnected && bpm > 0 ? bpm : '--'}
            </span>
            <span className="text-xs font-mono font-medium text-brand-muted">BPM</span>
          </div>

          <div className="pt-1 text-[10px] text-brand-muted truncate">
            {deviceConnected && bpm > 0
              ? activeZone.name.split('·')[1]?.trim() || activeZone.name
              : 'Dispositivo no vinculado'}
          </div>
        </div>

        {/* Real-time Calories Burned */}
        <div className="rounded-2xl border border-stoneborder bg-background p-3.5 flex flex-col justify-between space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium uppercase tracking-wider text-brand-muted">
              Gasto Calórico
            </span>
            <Flame className="h-3.5 w-3.5 text-mode-strength fill-mode-strength/20" />
          </div>

          <div className="flex items-baseline gap-1.5 pt-1">
            <span className="font-mono text-3xl sm:text-4xl font-bold tabular-nums text-brand tracking-tight">
              {accumulatedCalories.toFixed(0)}
            </span>
            <span className="text-xs font-mono font-medium text-brand-muted">Kcal</span>
          </div>

          <div className="pt-1 text-[10px] text-mode-strength font-mono tabular-nums">
            {deviceConnected && bpm > 0
              ? `${instantKcalPerMin.toFixed(1)} kcal/min`
              : '0.0 kcal/min'}
          </div>
        </div>
      </div>

      {/* 5-Phase Cardiovascular Spectrum Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-brand-muted">
          <span>Espectro Fisiológico</span>
          <span className="font-mono text-brand">
            {deviceConnected && bpm > 0 ? `${activeZone.rangePct} HRmax` : 'En reposo'}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1 h-2 rounded-full overflow-hidden bg-background p-0.5 border border-stoneborder/60">
          {([1, 2, 3, 4, 5] as CardioZoneNumber[]).map((zoneNum) => {
            const zInfo = zonesProfile.zones[zoneNum];
            const isCurrent = deviceConnected && bpm > 0 && activeZone.zone === zoneNum;
            return (
              <div
                key={zoneNum}
                className={`h-full rounded-sm transition-[transform,opacity] duration-300 ${
                  isCurrent
                    ? 'shadow-sm opacity-100 scale-y-125'
                    : 'opacity-30'
                }`}
                style={{
                  backgroundColor: zInfo.accentHex,
                }}
                title={`${zInfo.name} (${zInfo.minBpm}-${zInfo.maxBpm} bpm)`}
              />
            );
          })}
        </div>

        <div className="flex justify-between text-[9px] font-mono text-brand-muted px-0.5">
          <span>Z1 ({zonesProfile.zones[1].minBpm} bpm)</span>
          <span>Z2</span>
          <span>Z3</span>
          <span>Z4</span>
          <span>Z5 ({zonesProfile.zones[5].maxBpm} bpm)</span>
        </div>
      </div>

      {/* Target physiological explanation pill */}
      <div
        className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
          deviceConnected && bpm > 0 ? activeZone.badgeBg : 'border-stoneborder/60 bg-surface/50'
        }`}
      >
        <div className="flex items-start gap-1.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-current opacity-80" />
          <div className="space-y-0.5">
            <p className="font-medium text-brand">
              {deviceConnected && bpm > 0
                ? activeZone.metabolicTarget
                : 'Monitoreo cardiovascular de precisión'}
            </p>
            <p className="text-[10px] opacity-80">
              {deviceConnected && bpm > 0
                ? activeZone.perceivedEffort
                : 'Conecta tu reloj fitness o pulsómetro para medir zonas metabólicas y gasto calórico en vivo.'}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Step-by-Step Device Pairing Wizard Modal */}
      {showGuideModal &&
        mounted &&
        createPortal(
          <div
            onClick={() => setShowGuideModal(false)}
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/75 p-0 pt-[var(--k-safe-top)] sm:p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full md:max-w-[460px] max-h-[calc(100dvh-var(--k-safe-top)-1.5rem)] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border border-stoneborder bg-surface p-4 sm:p-5 space-y-4 shadow-2xl k-sheet-enter pb-[calc(var(--k-safe-bottom)+0.75rem)]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-stoneborder/70 pb-3">
                <div className="flex items-center gap-2">
                  <Watch className="h-4 w-4 text-gothic" />
                  <h3 className="font-gothic text-sm font-semibold tracking-wide text-brand">
                    Guía Paso a Paso: Vincular tu Reloj
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar guía de conexión"
                  onClick={() => setShowGuideModal(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-stoneborder bg-background text-brand-muted hover:text-brand transition-colors k-press"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Brand Switcher Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-stoneborder bg-background p-1 text-[11px]">
                {(
                  [
                    { id: 'xiaomi', label: 'Xiaomi / Redmi' },
                    { id: 'huawei', label: 'Huawei Band' },
                    { id: 'apple', label: 'Apple Watch' },
                    { id: 'garmin', label: 'Garmin / Polar' },
                    { id: 'samsung', label: 'Galaxy Watch' },
                    { id: 'browser', label: 'Navegadores' },
                  ] as { id: BrandTab; label: string }[]
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveGuideTab(id)}
                    className={`min-h-[38px] rounded-xl py-2 px-1 text-center font-medium transition-colors k-press ${
                      activeGuideTab === id
                        ? 'bg-elevated text-brand border border-stoneborder shadow-sm font-semibold'
                        : 'text-brand-muted hover:text-brand'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Brand Instructions Content */}
              <div className="space-y-3 text-xs leading-relaxed">
                {/* XIAOMI & REDMI */}
                {activeGuideTab === 'xiaomi' && (
                  <div className="space-y-3 k-view-enter">
                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">1</span>
                        Abre la aplicación Mi Fitness o Zepp Life
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        En tu teléfono, abre la app oficial donde tienes emparejada tu pulsera Xiaomi Smart Band (6, 7, 8 o 9) o reloj Redmi Watch.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">2</span>
                        Activa &quot;Compartir frecuencia cardíaca&quot;
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Ve a la pestaña <strong>Dispositivo</strong> (icono de pulsera abajo) → busca la opción <strong>&quot;Compartir frecuencia cardíaca con otros dispositivos&quot;</strong> (o <em>&quot;Transmitir FC&quot;</em>) y ponla en <strong>Activado</strong>.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">3</span>
                        Conecta en KAIROS
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Regresa a KAIROS, pulsa el botón <strong>&quot;Vincular Reloj&quot;</strong> y selecciona tu pulsera Xiaomi en la lista emergente. Tus pulsaciones aparecerán en tiempo real.
                      </p>
                    </div>
                  </div>
                )}

                {/* HUAWEI BAND 11 & HUAWEI SMART BANDS */}
                {activeGuideTab === 'huawei' && (
                  <div className="space-y-3 k-view-enter">
                    <div className="rounded-2xl border border-mode-cardio/45 bg-mode-cardio/12 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2 text-brand font-semibold text-xs">
                        <Sparkles className="h-4 w-4 shrink-0 text-mode-cardio" />
                        <span>100% Compatible con Huawei Band 11, Band 10, Band 9, Band 8 y Watch FIT</span>
                      </div>
                      <p className="text-[11px] text-brand-muted leading-relaxed">
                        Tu Huawei Band 11 transmite pulsaciones en vivo por Bluetooth Low Energy estándar (GATT Heart Rate). Para conectarla solo necesitas estos 2 pasos rápidos:
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mode-cardio/20 text-brand text-[11px] font-bold">1</span>
                        En tu Huawei Band 11 (Pantalla del reloj)
                      </span>
                      <p className="text-[11px] text-brand-muted leading-relaxed">
                        Desliza en la pantalla y entra en <Settings className="inline h-3 w-3 text-brand-muted -mt-0.5" /> <strong>Ajustes</strong> → <strong>Frecuencia Cardíaca</strong> → Activa <strong>&quot;Transmitir frecuencia cardíaca&quot;</strong> (Broadcast HR).
                      </p>
                      <div className="rounded-xl border border-stoneborder/70 bg-surface/50 p-2.5 text-[10px] text-brand-muted leading-snug flex items-start gap-1.5">
                        <Lightbulb className="h-3.5 w-3.5 shrink-0 text-gothic mt-0.5" />
                        <span><em>Atajo instantáneo al entrenar:</em> Al iniciar cualquier sesión de ejercicio en la pulsera (Fuerza o Carrera), desliza la pantalla hacia la derecha y toca <strong>&quot;Emitir FC&quot;</strong>.</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2.5">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mode-cardio/20 text-brand text-[11px] font-bold">2</span>
                        Toca &quot;Vincular Huawei Band 11&quot; en KAIROS
                      </span>
                      <p className="text-[11px] text-brand-muted leading-relaxed">
                        Toca el botón aquí abajo. Tu navegador abrirá la lista de dispositivos Bluetooth: selecciona tu <strong>HUAWEI Band 11</strong> y tus pulsaciones y gasto calórico aparecerán en vivo.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowGuideModal(false);
                          void connectBluetoothHeartRate('huawei');
                        }}
                        className="w-full min-h-[42px] flex items-center justify-center gap-2 rounded-xl bg-mode-cardio/20 border border-mode-cardio/50 py-2.5 px-3 text-xs font-semibold text-brand hover:bg-mode-cardio/30 transition-colors shadow-sm k-press"
                      >
                        <Bluetooth className="h-4 w-4 text-mode-cardio" />
                        <span>Vincular Huawei Band 11 Ahora</span>
                      </button>
                    </div>

                    <div className="rounded-2xl border border-mode-strength/35 bg-mode-strength/12 p-3 space-y-1.5">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5 shrink-0 text-mode-strength" />
                        Tip de 5 segundos si tu pulsera no aparece
                      </span>
                      <p className="text-[11px] text-brand-muted leading-relaxed">
                        Si la aplicación <strong>Salud de Huawei</strong> está corriendo en tu teléfono, puede bloquear temporalmente el Bluetooth. <strong>Cierra la app Salud de Huawei de la multitarea</strong> o desactiva y vuelve a activar el Bluetooth durante 3 segundos.
                      </p>
                    </div>
                  </div>
                )}

                {/* APPLE WATCH */}
                {activeGuideTab === 'apple' && (
                  <div className="space-y-3 k-view-enter">
                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">1</span>
                        ¿Por qué el Apple Watch necesita este paso?
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Apple bloquea el acceso de páginas web a Apple Health por privacidad. Para transmitir tus pulsaciones segundo a segundo a cualquier navegador, se utiliza un puente BLE estándar.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">2</span>
                        Instala la app gratuita HeartCast o Echo
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        En tu iPhone / Apple Watch, instala <strong>HeartCast</strong> (o <strong>Echo Heart Rate</strong>) desde la App Store. Abre la app en el Apple Watch y dale a <strong>&quot;Start&quot;</strong>. El reloj empezará a emitir tu pulso por Bluetooth.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">3</span>
                        Toca &quot;Vincular Reloj&quot; en KAIROS
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        KAIROS detectará la señal Bluetooth de tu Apple Watch de inmediato.
                      </p>
                    </div>
                  </div>
                )}

                {/* GARMIN & POLAR */}
                {activeGuideTab === 'garmin' && (
                  <div className="space-y-3 k-view-enter">
                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">1</span>
                        En Relojes Garmin (Forerunner / Fenix / Venu)
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Mantén presionado el botón de menú central → ve a <strong>Ajustes</strong> → <strong>Sensores y Accesorios</strong> → <strong>Frecuencia Cardíaca en Muñeca</strong> → Selecciona <strong>&quot;Transmitir FC&quot; (Broadcast HR)</strong>.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">2</span>
                        Bandas Pectorales (Polar H10, HRM-Pro, Wahoo)
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Las bandas de pecho se activan solas en cuanto te las colocas sobre el torso humedecido. No requieren configuración previa.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">3</span>
                        Toca &quot;Vincular Reloj&quot; en KAIROS
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Aparecerá en la lista al instante y se conectará con 1 solo toque.
                      </p>
                    </div>
                  </div>
                )}

                {/* SAMSUNG GALAXY WATCH */}
                {activeGuideTab === 'samsung' && (
                  <div className="space-y-3 k-view-enter">
                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">1</span>
                        Galaxy Watch 4, 5, 6, 7 (Wear OS)
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Abre Google Play Store en tu reloj e instala la aplicación gratuita <strong>Heart Rate to Bluetooth</strong> o <strong>HR Transmitter</strong>.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-brand text-xs flex items-center gap-1.5">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gothic/20 text-gothic text-[11px] font-bold">2</span>
                        Inicia la transmisión y vincula en KAIROS
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Pulsa &quot;Start Broadcast&quot; en tu reloj y luego toca <strong>&quot;Vincular Reloj&quot;</strong> en KAIROS.
                      </p>
                    </div>
                  </div>
                )}

                {/* NAVEGADORES: ANDROID VS IPHONE */}
                {activeGuideTab === 'browser' && (
                  <div className="space-y-3 k-view-enter">
                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-xs flex items-center gap-1.5 text-status-advance">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        Teléfonos Android (Samsung, Xiaomi, Huawei, Motorola)
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Soporte <strong>100% nativo de fábrica</strong>. Solo abre KAIROS en <strong>Google Chrome, Microsoft Edge, Brave o Samsung Internet</strong> y pulsa &quot;Vincular Reloj&quot;. No requiere ninguna app adicional en el teléfono.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-stoneborder bg-background p-3.5 space-y-2">
                      <span className="font-semibold text-xs flex items-center gap-1.5 text-mode-strength">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Teléfonos iPhone (iOS)
                      </span>
                      <p className="text-[11px] text-brand-muted">
                        Apple no habilita la API Web Bluetooth en navegadores web en iOS por políticas del sistema operativo. La vinculación directa con relojes opera de fábrica en dispositivos Android, Mac y Windows con Google Chrome o Edge.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stoneborder/70">
                <button
                  type="button"
                  onClick={() => {
                    setShowGuideModal(false);
                    connectBluetoothHeartRate(true);
                  }}
                  className="min-h-[42px] rounded-xl border border-stoneborder bg-background py-2.5 text-xs font-semibold text-brand hover:border-gothic/60 transition-colors k-press"
                >
                  Escanear Dispositivos
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="min-h-[42px] rounded-xl bg-brand py-2.5 text-xs font-bold text-background uppercase tracking-wider transition-opacity hover:opacity-90 k-press"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
