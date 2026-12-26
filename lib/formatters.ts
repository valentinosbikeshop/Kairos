import {
  CalisthenicsProgression,
  RirValue,
  TrainingMode,
  UserProfile,
  UserWorkoutDefaults,
} from '@/types/kairos';

export const MODE_META: Record<
  TrainingMode,
  {
    label: string;
    shortLabel: string;
    colorHex: string;
    accentHex: string;
    badgeClass: string;
    borderClass: string;
    accentBarClass: string;
    textClass: string;
    bgSoftClass: string;
    description: string;
    defaultRest: number;
  }
> = {
  hypertrophy: {
    label: 'Hipertrofia',
    shortLabel: 'Hipertrofia',
    colorHex: '#60A5FA',
    accentHex: '#60A5FA',
    badgeClass: 'bg-elevated text-brand border-stoneborder',
    borderClass: 'border-stoneborder',
    accentBarClass: 'bg-mode-hypertrophy',
    textClass: 'text-mode-hypertrophy',
    bgSoftClass: 'bg-elevated/60',
    description: 'Desarrollo muscular y control técnico',
    defaultRest: 120,
  },
  strength: {
    label: 'Fuerza',
    shortLabel: 'Fuerza',
    colorHex: '#F59E0B',
    accentHex: '#F59E0B',
    badgeClass: 'bg-elevated text-mode-strength border-stoneborder',
    borderClass: 'border-stoneborder',
    accentBarClass: 'bg-mode-strength',
    textClass: 'text-mode-strength',
    bgSoftClass: 'bg-elevated/60',
    description: 'Cargas pesadas y bajas repeticiones',
    defaultRest: 210,
  },
  calisthenics: {
    label: 'Calistenia',
    shortLabel: 'Calistenia',
    colorHex: '#10B981',
    accentHex: '#10B981',
    badgeClass: 'bg-elevated text-mode-calisthenics border-stoneborder',
    borderClass: 'border-stoneborder',
    accentBarClass: 'bg-mode-calisthenics',
    textClass: 'text-mode-calisthenics',
    bgSoftClass: 'bg-elevated/60',
    description: 'Dominio corporal, lastre e isometría',
    defaultRest: 150,
  },
  hyrox: {
    label: 'Hyrox',
    shortLabel: 'Hyrox',
    colorHex: '#F97316',
    accentHex: '#F97316',
    badgeClass: 'bg-elevated text-mode-hyrox border-stoneborder',
    borderClass: 'border-stoneborder',
    accentBarClass: 'bg-mode-hyrox',
    textClass: 'text-mode-hyrox',
    bgSoftClass: 'bg-elevated/60',
    description: 'Estaciones híbridas y carrera',
    defaultRest: 60,
  },
  cardio: {
    label: 'Cardio',
    shortLabel: 'Cardio',
    colorHex: '#38BDF8',
    accentHex: '#38BDF8',
    badgeClass: 'bg-elevated text-mode-cardio border-stoneborder',
    borderClass: 'border-stoneborder',
    accentBarClass: 'bg-mode-cardio',
    textClass: 'text-mode-cardio',
    bgSoftClass: 'bg-elevated/60',
    description: 'Cuerda, carrera, natación o bici',
    defaultRest: 60,
  },
};

export const LEVERAGE_FACTORS: Record<CalisthenicsProgression, number> = {
  Tuck: 1.0,
  'Advanced Tuck': 1.4,
  'One Leg': 1.7,
  Straddle: 2.0,
  'Half Lay': 2.5,
  Full: 3.0,
};

export function calculateE1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps) || weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function calculatePercentOf1RM(weightKg: number, reference1RmKg: number): number {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(reference1RmKg) ||
    weightKg <= 0 ||
    reference1RmKg <= 0
  ) {
    return 0;
  }
  return Math.min(120, Math.round((weightKg / reference1RmKg) * 1000) / 10);
}

export function calculateJumpRopeRpm(jumps: number, durationSeconds: number): number {
  if (
    !Number.isFinite(jumps) ||
    !Number.isFinite(durationSeconds) ||
    jumps <= 0 ||
    durationSeconds <= 0
  ) {
    return 0;
  }
  return Math.round((jumps / durationSeconds) * 60);
}

export function estimateJumpRopeKcal(
  jumps: number,
  durationSeconds: number,
  weightKg = 75
): number {
  if (
    !Number.isFinite(jumps) ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    jumps <= 0
  ) {
    return 0;
  }
  const safeWeight = Number.isFinite(weightKg) && weightKg > 20 ? weightKg : 75;
  const rpm = calculateJumpRopeRpm(jumps, durationSeconds);
  const met = rpm >= 150 ? 12.3 : rpm >= 120 ? 11.0 : 9.2;
  const hours = durationSeconds / 3600;
  return Math.round(met * safeWeight * hours);
}

export function calculateRunningPaceSecPerKm(distanceMeters: number, durationSeconds: number): number {
  if (
    !Number.isFinite(distanceMeters) ||
    !Number.isFinite(durationSeconds) ||
    distanceMeters <= 0 ||
    durationSeconds <= 0
  ) {
    return 0;
  }
  return (durationSeconds / distanceMeters) * 1000;
}

export function calculateSpeedKmh(distanceMeters: number, durationSeconds: number): number {
  if (
    !Number.isFinite(distanceMeters) ||
    !Number.isFinite(durationSeconds) ||
    distanceMeters <= 0 ||
    durationSeconds <= 0
  ) {
    return 0;
  }
  const km = distanceMeters / 1000;
  const hours = durationSeconds / 3600;
  return Math.round((km / hours) * 10) / 10;
}

export function calculateSwimPaceSecPer100m(totalMeters: number, durationSeconds: number): number {
  if (
    !Number.isFinite(totalMeters) ||
    !Number.isFinite(durationSeconds) ||
    totalMeters <= 0 ||
    durationSeconds <= 0
  ) {
    return 0;
  }
  return (durationSeconds / totalMeters) * 100;
}

export function calculateIsometricScore(
  seconds: number,
  progression: CalisthenicsProgression,
  addedWeightKg: number
): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  const factor = LEVERAGE_FACTORS[progression] ?? 1.0;
  const safeAdded = Number.isFinite(addedWeightKg) ? addedWeightKg : 0;
  const loadMultiplier = Math.max(0.5, 1 + safeAdded / 40);
  return Math.round(seconds * factor * loadMultiplier * 10) / 10;
}

export function isEffectiveRir(rir: RirValue): boolean {
  return rir === '0' || rir === '1' || rir === '2' || rir === '3';
}

export function formatMmSs(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.round(totalSeconds)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatHhMmSs(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimerMs(ms: number, showTenths = true): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalSeconds = Math.floor(safeMs / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const tenths = Math.floor((safeMs % 1000) / 100);
  const base = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return showTenths ? `${base}.${tenths}` : base;
}

export function parseMmSsInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':');
    const mins = Math.max(0, parseInt(parts[0] || '0', 10) || 0);
    const secs = Math.max(0, parseInt(parts[1] || '0', 10) || 0);
    return mins * 60 + secs;
  }
  const num = parseFloat(trimmed);
  return Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0;
}

export function formatShortDateEs(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatFullDateEs(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Calcula la edad exacta en años cumplidos a partir de una fecha YYYY-MM-DD.
 * Devuelve null si la fecha es inválida o futura.
 */
export function getAgeFromBirthDate(birthDate: string | undefined | null, now = new Date()): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split('-').map((v) => parseInt(v, 10));
  const birth = new Date(y, m - 1, d);
  if (
    Number.isNaN(birth.getTime()) ||
    birth.getFullYear() !== y ||
    birth.getMonth() !== m - 1 ||
    birth.getDate() !== d ||
    birth.getTime() > now.getTime()
  ) {
    return null;
  }
  let age = now.getFullYear() - y;
  const hadBirthdayThisYear =
    now.getMonth() > m - 1 || (now.getMonth() === m - 1 && now.getDate() >= d);
  if (!hadBirthdayThisYear) age -= 1;
  return age;
}

/** Edad vigente del perfil: usa la fecha de nacimiento si existe (se actualiza sola cada cumpleaños). */
export function getProfileAge(profile: { birthDate?: string; age?: number } | null | undefined): number | null {
  if (!profile) return null;
  const fromBirth = getAgeFromBirthDate(profile.birthDate);
  if (fromBirth !== null) return fromBirth;
  return typeof profile.age === 'number' && profile.age > 0 ? profile.age : null;
}

export function toLocalDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function getResolvedWorkoutDefaults(
  profile: UserProfile | null | undefined
): UserWorkoutDefaults {
  const custom = profile?.workoutDefaults;
  return {
    defaultRestSeconds:
      custom?.defaultRestSeconds && custom.defaultRestSeconds >= 10
        ? custom.defaultRestSeconds
        : 120,
    defaultReps:
      custom?.defaultReps && custom.defaultReps >= 1 ? custom.defaultReps : 10,
    defaultEffectiveSets:
      custom?.defaultEffectiveSets && custom.defaultEffectiveSets >= 1
        ? custom.defaultEffectiveSets
        : 3,
    defaultWarmupSets:
      typeof custom?.defaultWarmupSets === 'number' && custom.defaultWarmupSets >= 0
        ? custom.defaultWarmupSets
        : 0,
    defaultRir: custom?.defaultRir ?? '2',
    defaultRpe:
      custom?.defaultRpe && custom.defaultRpe >= 5 ? custom.defaultRpe : 8.0,
    defaultIsometricSeconds:
      custom?.defaultIsometricSeconds && custom.defaultIsometricSeconds >= 5
        ? custom.defaultIsometricSeconds
        : 15,
    autoStartRestTimer: custom?.autoStartRestTimer !== false,
  };
}

export function uid(prefix = 'k'): string {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return `${prefix}_${globalThis.crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export interface KairosQuote {
  id: string;
  text: string;
  principle: string;
}

export const KAIROS_QUOTES: KairosQuote[] = [
  {
    id: 'q1',
    text: 'El hierro no escucha excusas ni promesas; solo responde a la constancia en silencio.',
    principle: 'Constancia',
  },
  {
    id: 'q2',
    text: 'La disciplina comienza justo en el instante en que desaparecen las ganas.',
    principle: 'Templanza',
  },
  {
    id: 'q3',
    text: 'Forja tu cuerpo con la paciencia de quien talla piedra: sin prisa y sin pausa.',
    principle: 'Paciencia',
  },
  {
    id: 'q4',
    text: 'Cada serie ejecutada con rigor hoy es una deuda menos con quien quieres llegar a ser.',
    principle: 'Propósito',
  },
  {
    id: 'q5',
    text: 'No entrenes para impresionar la mirada ajena; entrena para sostener tu propia palabra.',
    principle: 'Integridad',
  },
  {
    id: 'q6',
    text: 'El cansancio pasa en horas; el orgullo de haber cumplido permanece.',
    principle: 'Firmeza',
  },
  {
    id: 'q7',
    text: 'Domina el descanso con la misma seriedad con la que dominas el esfuerzo.',
    principle: 'Equilibrio',
  },
  {
    id: 'q8',
    text: 'Un día ordinario cumplido con excelencia vale más que diez planes perfectos sin empezar.',
    principle: 'Ejecución',
  },
  {
    id: 'q9',
    text: 'La verdadera fuerza nace en la calma antes de levantar la carga.',
    principle: 'Serenidad',
  },
  {
    id: 'q10',
    text: 'Tu único rival real es la versión de ayer que intentó conformarse.',
    principle: 'Superación',
  },
];

export function getDailyMotivationalQuote(date = new Date()): KairosQuote {
  const daySeed =
    date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  return KAIROS_QUOTES[Math.abs(daySeed) % KAIROS_QUOTES.length];
}
