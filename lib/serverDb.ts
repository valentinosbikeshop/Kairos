import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { promisify } from 'util';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AudioSettings,
  AuthenticatedUser,
  ExerciseCatalogItem,
  UserProfile,
  UserRoutine,
  WorkoutSession,
} from '@/types/kairos';
import { ActiveWorkoutDraft, createEmptyWorkoutDraft, defaultAudioSettings } from '@/lib/storage';
import {
  cleanActiveWorkoutExercises,
  cleanAllRoutineExercises,
  sanitizeExerciseName,
} from '@/lib/exerciseClassifierEngine';

const scryptAsync = promisify(crypto.scrypt);

export interface StoredAccountRecord {
  id: string;
  username: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAtIso: string;
  onboardingCompleted: boolean;
  profile: UserProfile | null;
  routine: UserRoutine | null;
  sessions: WorkoutSession[];
  customExercises: ExerciseCatalogItem[];
  audioSettings: AudioSettings;
  activeWorkout: ActiveWorkoutDraft | null;
}

interface DatabaseFileSchema {
  version: 2;
  hmacSecret: string;
  users: StoredAccountRecord[];
}

export const SESSION_COOKIE_NAME = 'kairos_session_v2';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days
const SUPABASE_FETCH_TIMEOUT_MS = 8000;
const USER_ID_PATTERN = /^[a-zA-Z0-9_-]{4,64}$/;
const ISSUED_AT_PATTERN = /^[0-9a-z]{4,16}$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

// Resolve writable database directory: on Vercel serverless /tmp is writable, locally process.cwd()/data
const IS_VERCEL = Boolean(process.env.VERCEL || process.env.NEXT_PUBLIC_VERCEL_ENV);
const DATA_DIR = IS_VERCEL ? '/tmp' : path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'kairos-accounts.json');

// In-process async mutex serializing read -> mutate -> atomic write for local JSON DB
let writeChain: Promise<void> = Promise.resolve();

// Cached Supabase client singleton
let supabaseClientInstance: SupabaseClient | null = null;
let supabaseChecked = false;
let warnedAboutAnonKey = false;
let warnedAboutSessionSecret = false;
let ephemeralSecret: string | null = null;
let cachedLocalHmacSecret: string | null = null;

function createTimeoutFetch(timeoutMs: number): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (init?.signal) {
      if (init.signal.aborted) {
        controller.abort();
      } else {
        init.signal.addEventListener('abort', () => controller.abort(), { once: true });
      }
    }
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}

function getSupabaseClient(): SupabaseClient | null {
  if (supabaseChecked) return supabaseClientInstance;
  supabaseChecked = true;

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey =
    process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const key = serviceKey || anonKey;

  if (!serviceKey && anonKey && !warnedAboutAnonKey) {
    warnedAboutAnonKey = true;
    console.warn(
      '[Security Warning] Using SUPABASE_ANON_KEY in serverDb. Configure SUPABASE_SERVICE_ROLE_KEY and tighten RLS policy in Supabase.'
    );
  }

  if (url && key && url.startsWith('http')) {
    try {
      supabaseClientInstance = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { fetch: createTimeoutFetch(SUPABASE_FETCH_TIMEOUT_MS) },
      });
      return supabaseClientInstance;
    } catch {
      supabaseClientInstance = null;
    }
  }
  return null;
}

async function resolveMasterSecret(): Promise<string> {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  // Derive consistently across serverless instances from SUPABASE_SERVICE_ROLE_KEY if set (never hardcoded in repo)
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey && serviceKey.length >= 16) {
    if (!warnedAboutSessionSecret) {
      warnedAboutSessionSecret = true;
      console.warn(
        '[Security Warning] SESSION_SECRET not set; deriving HMAC key from SUPABASE_SERVICE_ROLE_KEY. Set a dedicated SESSION_SECRET (>=32 chars) in Vercel env.'
      );
    }
    return crypto
      .createHmac('sha256', serviceKey)
      .update('kairos-session-key-v2')
      .digest('hex');
  }

  if (!IS_VERCEL) {
    if (cachedLocalHmacSecret) return cachedLocalHmacSecret;
    const db = await ensureLocalDbLoaded();
    cachedLocalHmacSecret = db.hmacSecret;
    return db.hmacSecret;
  }

  if (!ephemeralSecret) {
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
    console.error(
      '[Security Critical] Neither SESSION_SECRET nor SUPABASE_SERVICE_ROLE_KEY is configured in production! Sessions will not survive serverless cold starts or multiple instances.'
    );
  }
  return ephemeralSecret;
}

/**
 * Compacts sessions to occupy minimal storage footprint while keeping biomechanical
 * grip variants and AI-researched deep profiles intact.
 */
export function compactSessionForStorage(session: WorkoutSession): WorkoutSession {
  return {
    id: session.id,
    title: (session.title || '').trim().slice(0, 100),
    dateIso: session.dateIso,
    startedAtMs: Number.isFinite(session.startedAtMs) ? session.startedAtMs : Date.now(),
    durationSeconds: Math.max(0, Math.round(Number(session.durationSeconds) || 0)),
    notes: session.notes ? session.notes.trim().slice(0, 300) : undefined,
    blocks: (Array.isArray(session.blocks) ? session.blocks : []).map((b) => ({
      id: b.id,
      title: (b.title || '').trim().slice(0, 60),
      mode: b.mode,
      cardioDiscipline: b.cardioDiscipline,
      exercises: (Array.isArray(b.exercises) ? b.exercises : []).map((ex) => ({
        id: ex.id,
        catalogId: ex.catalogId,
        name: sanitizeExerciseName((ex.name || '').trim()).slice(0, 80),
        mode: ex.mode,
        muscleGroup: ex.muscleGroup || 'General',
        defaultRestSeconds: Number.isFinite(ex.defaultRestSeconds) ? ex.defaultRestSeconds : 90,
        targetWeightKg:
          typeof ex.targetWeightKg === 'number' && Number.isFinite(ex.targetWeightKg)
            ? Math.round(ex.targetWeightKg * 100) / 100
            : undefined,
        gripVariant: ex.gripVariant,
        cardioDiscipline: ex.cardioDiscipline,
        calisthenicsSubType: ex.calisthenicsSubType,
        notes: ex.notes ? ex.notes.trim().slice(0, 200) : undefined,
        referenceOneRmKg:
          typeof ex.referenceOneRmKg === 'number' && Number.isFinite(ex.referenceOneRmKg)
            ? Math.round(ex.referenceOneRmKg * 10) / 10
            : undefined,
        deepProfile: ex.deepProfile?.isAiResearched ? ex.deepProfile : undefined,
        hypertrophySets: ex.hypertrophySets?.map((s) => ({
          id: s.id,
          weightKg: Math.round((Number(s.weightKg) || 0) * 100) / 100,
          reps: Math.max(0, Math.round(Number(s.reps) || 0)),
          rir: s.rir,
          setType: s.setType,
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        strengthSets: ex.strengthSets?.map((s) => ({
          id: s.id,
          weightKg: Math.round((Number(s.weightKg) || 0) * 100) / 100,
          reps: Math.max(0, Math.round(Number(s.reps) || 0)),
          rpe: Number(s.rpe) || 8,
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        calisthenicsDynamicSets: ex.calisthenicsDynamicSets?.map((s) => ({
          id: s.id,
          variation: (s.variation || '').slice(0, 60),
          addedWeightKg: Math.round((Number(s.addedWeightKg) || 0) * 100) / 100,
          assistanceNote: s.assistanceNote ? s.assistanceNote.slice(0, 60) : undefined,
          reps: Math.max(0, Math.round(Number(s.reps) || 0)),
          rir: s.rir,
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        calisthenicsIsometricSets: ex.calisthenicsIsometricSets?.map((s) => ({
          id: s.id,
          progression: s.progression,
          targetSeconds: Math.max(0, Math.round(Number(s.targetSeconds) || 0)),
          actualSeconds: Math.max(0, Math.round(Number(s.actualSeconds) || 0)),
          addedWeightKg: Math.round((Number(s.addedWeightKg) || 0) * 100) / 100,
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        hyroxSets: ex.hyroxSets?.map((s) => ({
          id: s.id,
          station: s.station,
          distanceMeters: Math.max(0, Math.round(Number(s.distanceMeters) || 0)),
          reps: Math.max(0, Math.round(Number(s.reps) || 0)),
          implementWeightKg: Math.max(0, Math.round((Number(s.implementWeightKg) || 0) * 100) / 100),
          splitSeconds: Math.max(0, Math.round(Number(s.splitSeconds) || 0)),
          roxzoneSeconds: Math.max(0, Math.round(Number(s.roxzoneSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        jumpRopeSets: ex.jumpRopeSets?.map((s) => ({
          id: s.id,
          durationSeconds: Math.max(0, Math.round(Number(s.durationSeconds) || 0)),
          jumps: Math.max(0, Math.round(Number(s.jumps) || 0)),
          misses: Math.max(0, Math.round(Number(s.misses) || 0)),
          style: s.style,
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        runningSets: ex.runningSets?.map((s) => ({
          id: s.id,
          durationSeconds: Math.max(0, Math.round(Number(s.durationSeconds) || 0)),
          distanceMeters: Math.max(0, Math.round(Number(s.distanceMeters) || 0)),
          inclinePercent: Math.round((Number(s.inclinePercent) || 0) * 10) / 10,
          runType: s.runType,
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        swimmingSets: ex.swimmingSets?.map((s) => ({
          id: s.id,
          poolLengthMeters: s.poolLengthMeters === 50 ? 50 : 25,
          laps: Math.max(0, Math.round(Number(s.laps) || 0)),
          stroke: s.stroke,
          durationSeconds: Math.max(0, Math.round(Number(s.durationSeconds) || 0)),
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
        cyclingSets: ex.cyclingSets?.map((s) => ({
          id: s.id,
          durationSeconds: Math.max(0, Math.round(Number(s.durationSeconds) || 0)),
          distanceMeters: Math.max(0, Math.round(Number(s.distanceMeters) || 0)),
          avgWatts: Math.max(0, Math.round(Number(s.avgWatts) || 0)),
          cadenceRpm: Math.max(0, Math.round(Number(s.cadenceRpm) || 0)),
          restSeconds: Math.max(0, Math.round(Number(s.restSeconds) || 0)),
          completed: Boolean(s.completed),
        })),
      })),
    })),
    timerLogs: (Array.isArray(session.timerLogs) ? session.timerLogs : [])
      .filter((t) => t && t.kind !== 'rest')
      .map((t) => ({
        id: t.id,
        kind: t.kind,
        label: (t.label || '').slice(0, 80),
        recordedAtIso: t.recordedAtIso || new Date().toISOString(),
        plannedSeconds: Math.max(0, Math.round(Number(t.plannedSeconds) || 0)),
        elapsedSeconds: Math.max(0, Math.round(Number(t.elapsedSeconds) || 0)),
        workSecondsCompleted: Math.max(0, Math.round(Number(t.workSecondsCompleted) || 0)),
        roundsCompleted: Math.max(0, Math.round(Number(t.roundsCompleted) || 0)),
        totalRounds: Math.max(0, Math.round(Number(t.totalRounds) || 0)),
        endedReason: t.endedReason,
      })),
  };
}

// ==============================================================================
// LOCAL JSON FILE ADAPTER (Resilient fallback with serialized atomic mutations)
// ==============================================================================

async function ensureLocalDbLoaded(): Promise<DatabaseFileSchema> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseFileSchema>;
    if (parsed && Array.isArray(parsed.users)) {
      const hasSecret = typeof parsed.hmacSecret === 'string' && parsed.hmacSecret.length >= 32;
      const secret = hasSecret
        ? (parsed.hmacSecret as string)
        : crypto.randomBytes(32).toString('hex');
      if (!cachedLocalHmacSecret) {
        cachedLocalHmacSecret = secret;
      }
      return {
        version: 2,
        hmacSecret: secret,
        users: parsed.users,
      };
    }
  } catch {
    // Fresh DB creation
  }

  const secret = cachedLocalHmacSecret || crypto.randomBytes(32).toString('hex');
  cachedLocalHmacSecret = secret;
  const fresh: DatabaseFileSchema = {
    version: 2,
    hmacSecret: secret,
    users: [],
  };

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await writeDbFileAtomic(fresh);
  } catch {
    // Ignore in read-only environments
  }
  return fresh;
}

async function writeDbFileAtomic(db: DatabaseFileSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const uniqueSuffix = `${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}`;
  const tmpFile = `${DB_FILE}.${uniqueSuffix}.tmp`;
  try {
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
    await fs.rename(tmpFile, DB_FILE);
  } catch (err) {
    try {
      await fs.unlink(tmpFile);
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }
}

/**
 * Serializes read -> mutate -> atomic write strictly inside writeChain so concurrent
 * local requests can never suffer lost-update races.
 */
async function withLocalDbMutation<T>(
  mutator: (db: DatabaseFileSchema) => { result: T; changed: boolean } | Promise<{ result: T; changed: boolean }>
): Promise<T> {
  let out!: T;
  let caughtErr: unknown = null;
  let failed = false;

  const task = writeChain.then(async () => {
    try {
      const db = await ensureLocalDbLoaded();
      const { result, changed } = await mutator(db);
      if (changed) {
        await writeDbFileAtomic(db);
      }
      out = result;
    } catch (err) {
      failed = true;
      caughtErr = err;
    }
  });

  writeChain = task.catch(() => {});
  await task;

  if (failed) throw caughtErr;
  return out;
}

// ==============================================================================
// PASSWORD SECURITY & TOKENS (Async non-blocking scrypt + HMAC-SHA256)
// ==============================================================================

async function hashPasswordAsync(password: string, saltHex: string): Promise<string> {
  const derived = (await scryptAsync(password, saltHex, 64)) as Buffer;
  return derived.toString('hex');
}

async function verifyPasswordAsync(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  try {
    if (typeof password !== 'string' || password.length > MAX_PASSWORD_LENGTH) return false;
    const computed = Buffer.from(await hashPasswordAsync(password, saltHex), 'hex');
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (computed.length !== expected.length) return false;
    return crypto.timingSafeEqual(computed, expected);
  } catch {
    return false;
  }
}

const DUMMY_SALT = '00112233445566778899aabbccddeeff';
const DUMMY_HASH = '00'.repeat(64);

export function sanitizePublicUser(record: StoredAccountRecord): AuthenticatedUser {
  return {
    id: record.id,
    username: record.username,
    displayName: record.displayName,
    createdAtIso: record.createdAtIso,
    onboardingCompleted: Boolean(record.onboardingCompleted),
  };
}

export function extractPublicSnapshot(record: StoredAccountRecord) {
  return {
    user: sanitizePublicUser(record),
    profile: record.profile ?? null,
    routine: record.routine ?? null,
    sessions: Array.isArray(record.sessions) ? record.sessions : [],
    customExercises: Array.isArray(record.customExercises) ? record.customExercises : [],
    audioSettings: record.audioSettings ?? defaultAudioSettings(),
    activeWorkout: record.activeWorkout ?? createEmptyWorkoutDraft(),
  };
}

const authAttemptsMap = new Map<string, { count: number; windowStart: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_ENTRIES = 1000;

function pruneRateLimitMap(now: number): void {
  if (authAttemptsMap.size < RATE_LIMIT_MAX_ENTRIES) return;
  for (const [k, v] of authAttemptsMap.entries()) {
    if (now - v.windowStart > RATE_LIMIT_WINDOW_MS) {
      authAttemptsMap.delete(k);
    }
  }
  if (authAttemptsMap.size >= RATE_LIMIT_MAX_ENTRIES) {
    // Hard eviction of oldest entries to cap memory
    let drop = 200;
    for (const k of authAttemptsMap.keys()) {
      authAttemptsMap.delete(k);
      if (--drop <= 0) break;
    }
  }
}

export function checkAuthRateLimit(key: string, maxPerMinute = 15): boolean {
  const now = Date.now();
  pruneRateLimitMap(now);
  const entry = authAttemptsMap.get(key);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    authAttemptsMap.set(key, { count: 1, windowStart: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= maxPerMinute;
}

export async function createSignedToken(userId: string): Promise<string> {
  const secret = await resolveMasterSecret();
  const issuedAt = Date.now().toString(36);
  const payload = `${userId}.${issuedAt}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export async function verifySignedToken(token: string | null | undefined): Promise<string | null> {
  if (!token || typeof token !== 'string' || token.length > 256) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, issuedAt, providedSig] = parts;
  if (!USER_ID_PATTERN.test(userId) || !ISSUED_AT_PATTERN.test(issuedAt) || !providedSig) {
    return null;
  }
  const issuedMs = parseInt(issuedAt, 36);
  const now = Date.now();
  if (
    !Number.isFinite(issuedMs) ||
    issuedMs > now + 60_000 ||
    now - issuedMs > SESSION_MAX_AGE_SECONDS * 1000
  ) {
    return null;
  }

  const secret = await resolveMasterSecret();
  const payload = `${userId}.${issuedAt}`;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const user = await getUserRecordById(userId);
  return user ? user.id : null;
}

function mapRowToRecord(data: Record<string, unknown>): StoredAccountRecord {
  return {
    id: String(data.id),
    username: String(data.username),
    displayName: String(data.display_name),
    passwordSalt: String(data.password_salt),
    passwordHash: String(data.password_hash),
    createdAtIso: String(data.created_at),
    onboardingCompleted: Boolean(data.onboarding_completed),
    profile: (data.profile as UserProfile | null) ?? null,
    routine: (data.routine as UserRoutine | null) ?? null,
    sessions: Array.isArray(data.sessions) ? (data.sessions as WorkoutSession[]) : [],
    customExercises: Array.isArray(data.custom_exercises)
      ? (data.custom_exercises as ExerciseCatalogItem[])
      : [],
    audioSettings: (data.audio_settings as AudioSettings) ?? defaultAudioSettings(),
    activeWorkout: (data.active_workout as ActiveWorkoutDraft | null) ?? createEmptyWorkoutDraft(),
  };
}

// ==============================================================================
// CORE MULTI-USER CRUD OPERATIONS (Supabase Cloud DB + Local Fallback)
// ==============================================================================

type AuthOperationResult =
  | { ok: true; record: StoredAccountRecord }
  | { ok: false; error: string; status?: number };

export async function registerAccount(input: {
  username: string;
  displayName: string;
  password: string;
  clientIp?: string;
}): Promise<AuthOperationResult> {
  const cleanUsername = String(input.username || '').trim().toLowerCase().slice(0, 80);
  const cleanName = (String(input.displayName || '').trim() || cleanUsername).slice(0, 80);
  const password = String(input.password || '');
  const ipKey = input.clientIp || 'unknown';

  if (
    !checkAuthRateLimit(`reg_ip_${ipKey}`, 20) ||
    !checkAuthRateLimit(`reg_${cleanUsername}`, 10)
  ) {
    return {
      ok: false,
      error: 'Demasiados intentos. Espera un minuto e intenta de nuevo.',
      status: 429,
    };
  }

  if (cleanUsername.length < 3 || !/^[a-z0-9._@+-]+$/i.test(cleanUsername)) {
    return {
      ok: false,
      error: 'El usuario o correo debe tener al menos 3 caracteres válidos (sin espacios).',
      status: 400,
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      status: 400,
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`,
      status: 400,
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await hashPasswordAsync(password, salt);

  const newRecord: StoredAccountRecord = {
    id: `usr_${crypto.randomBytes(12).toString('hex')}`,
    username: cleanUsername,
    displayName: cleanName,
    passwordSalt: salt,
    passwordHash: hash,
    createdAtIso: new Date().toISOString(),
    onboardingCompleted: false,
    profile: null,
    routine: null,
    sessions: [],
    customExercises: [],
    audioSettings: defaultAudioSettings(),
    activeWorkout: createEmptyWorkoutDraft(),
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data: existing } = await supabase
        .from('kairos_users')
        .select('id')
        .eq('username', cleanUsername)
        .maybeSingle();

      if (existing) {
        return {
          ok: false,
          error: 'Ese usuario ya existe. Inicia sesión con tu contraseña.',
          status: 409,
        };
      }

      const { error: insertError } = await supabase.from('kairos_users').insert({
        id: newRecord.id,
        username: newRecord.username,
        display_name: newRecord.displayName,
        password_salt: newRecord.passwordSalt,
        password_hash: newRecord.passwordHash,
        created_at: newRecord.createdAtIso,
        onboarding_completed: false,
        profile: null,
        routine: null,
        sessions: [],
        custom_exercises: [],
        audio_settings: newRecord.audioSettings,
        active_workout: newRecord.activeWorkout,
      });

      if (insertError) {
        if (insertError.code === '23505') {
          return {
            ok: false,
            error: 'Ese usuario ya existe. Inicia sesión con tu contraseña.',
            status: 409,
          };
        }
        console.error('[Supabase Register Error]:', insertError.code, insertError.message);
        return {
          ok: false,
          error: 'Error al registrar la cuenta en la nube. Intenta de nuevo.',
          status: 503,
        };
      }

      return { ok: true, record: newRecord };
    } catch (err) {
      console.error('[Supabase Register Exception]:', err instanceof Error ? err.message : 'unknown');
      if (IS_VERCEL) {
        return {
          ok: false,
          error: 'Servicio de base de datos no disponible temporalmente. Reintenta en unos segundos.',
          status: 503,
        };
      }
    }
  }

  return withLocalDbMutation<AuthOperationResult>((db) => {
    if (db.users.some((u) => u.username === cleanUsername)) {
      return {
        result: {
          ok: false,
          error: 'Ese usuario ya existe. Inicia sesión con tu contraseña.',
          status: 409,
        },
        changed: false,
      };
    }
    db.users.push(newRecord);
    return { result: { ok: true, record: newRecord }, changed: true };
  });
}

export async function authenticateAccount(input: {
  username: string;
  password: string;
  clientIp?: string;
}): Promise<
  | { ok: true; record: StoredAccountRecord }
  | { ok: false; error: string; status?: number }
> {
  const cleanUsername = String(input.username || '').trim().toLowerCase().slice(0, 80);
  const password = String(input.password || '');
  const ipKey = input.clientIp || 'unknown';

  if (
    !checkAuthRateLimit(`login_ip_${ipKey}`, 25) ||
    !checkAuthRateLimit(`login:${cleanUsername}`, 12)
  ) {
    return {
      ok: false,
      error: 'Demasiados intentos de acceso. Espera 1 minuto.',
      status: 429,
    };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('kairos_users')
        .select('*')
        .eq('username', cleanUsername)
        .maybeSingle();

      if (!error) {
        if (!data) {
          // Equalize timing to hinder username enumeration
          await verifyPasswordAsync(password, DUMMY_SALT, DUMMY_HASH);
          return { ok: false, error: 'Usuario o contraseña incorrectos.', status: 401 };
        }

        const record = mapRowToRecord(data as Record<string, unknown>);
        const valid = await verifyPasswordAsync(password, record.passwordSalt, record.passwordHash);
        if (valid) {
          return { ok: true, record };
        }
        return { ok: false, error: 'Usuario o contraseña incorrectos.', status: 401 };
      }

      console.error('[Supabase Auth Error]:', error.code, error.message);
      if (IS_VERCEL) {
        return {
          ok: false,
          error: 'Servicio de autenticación no disponible temporalmente.',
          status: 503,
        };
      }
    } catch (err) {
      console.error('[Supabase Auth Exception]:', err instanceof Error ? err.message : 'unknown');
      if (IS_VERCEL) {
        return {
          ok: false,
          error: 'Servicio de autenticación no disponible temporalmente.',
          status: 503,
        };
      }
    }
  }

  const db = await ensureLocalDbLoaded();
  const record = db.users.find((u) => u.username === cleanUsername);
  if (!record) {
    await verifyPasswordAsync(password, DUMMY_SALT, DUMMY_HASH);
    return { ok: false, error: 'Usuario o contraseña incorrectos.', status: 401 };
  }
  const valid = await verifyPasswordAsync(password, record.passwordSalt, record.passwordHash);
  if (!valid) {
    return { ok: false, error: 'Usuario o contraseña incorrectos.', status: 401 };
  }
  return { ok: true, record };
}

/**
 * Password rotation requires proof of identity: EITHER an authenticated session matching
 * the target user OR the account's current valid password (timing-safe verified).
 * Unauthenticated username-only resets are explicitly forbidden (prevents account takeover).
 */
export async function resetAccountPassword(input: {
  username: string;
  currentPassword?: string;
  authenticatedUserId?: string | null;
  newPassword: string;
  clientIp?: string;
}): Promise<
  | { ok: true; record: StoredAccountRecord }
  | { ok: false; error: string; status?: number }
> {
  const cleanUsername = String(input.username || '').trim().toLowerCase().slice(0, 80);
  const newPassword = String(input.newPassword || '');
  const currentPassword =
    typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const ipKey = input.clientIp || 'unknown';

  if (
    !checkAuthRateLimit(`reset_ip_${ipKey}`, 15) ||
    !checkAuthRateLimit(`reset:${cleanUsername}`, 8)
  ) {
    return {
      ok: false,
      error: 'Demasiados intentos. Espera 1 minuto antes de reintentar.',
      status: 429,
    };
  }

  if (cleanUsername.length < 3) {
    return { ok: false, error: 'Ingresa un usuario o correo válido.', status: 400 };
  }
  if (!currentPassword && !input.authenticatedUserId) {
    return {
      ok: false,
      error:
        'Por seguridad, para cambiar tu contraseña debes ingresar tu contraseña actual o iniciar sesión primero. Si la olvidaste, solicita asistencia al administrador.',
      status: 401,
    };
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      status: 400,
    };
  }
  if (newPassword.length > MAX_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `La nueva contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`,
      status: 400,
    };
  }

  const newSalt = crypto.randomBytes(16).toString('hex');
  const newHash = await hashPasswordAsync(newPassword, newSalt);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data: existing, error: findError } = await supabase
        .from('kairos_users')
        .select('*')
        .eq('username', cleanUsername)
        .maybeSingle();

      if (findError) {
        if (IS_VERCEL) {
          return {
            ok: false,
            error: 'No se pudo verificar la cuenta temporalmente.',
            status: 503,
          };
        }
      } else {
        if (!existing) {
          await verifyPasswordAsync(currentPassword, DUMMY_SALT, DUMMY_HASH);
          return { ok: false, error: 'Credenciales inválidas o cuenta no encontrada.', status: 401 };
        }

        const existingRec = mapRowToRecord(existing as Record<string, unknown>);
        const authorizedBySession =
          Boolean(input.authenticatedUserId) && input.authenticatedUserId === existingRec.id;
        const authorizedByPassword =
          currentPassword.length > 0 &&
          (await verifyPasswordAsync(
            currentPassword,
            existingRec.passwordSalt,
            existingRec.passwordHash
          ));

        if (!authorizedBySession && !authorizedByPassword) {
          return {
            ok: false,
            error: 'La contraseña actual no es correcta.',
            status: 401,
          };
        }

        const { data, error: updateError } = await supabase
          .from('kairos_users')
          .update({
            password_salt: newSalt,
            password_hash: newHash,
          })
          .eq('id', existingRec.id)
          .select('*')
          .maybeSingle();

        if (updateError || !data) {
          return {
            ok: false,
            error: 'Error al actualizar la contraseña en el servidor.',
            status: 500,
          };
        }

        return { ok: true, record: mapRowToRecord(data as Record<string, unknown>) };
      }
    } catch (err) {
      console.error('[Supabase Reset Password Exception]:', err instanceof Error ? err.message : 'unknown');
      if (IS_VERCEL) {
        return {
          ok: false,
          error: 'Servicio temporalmente no disponible.',
          status: 503,
        };
      }
    }
  }

  return withLocalDbMutation<AuthOperationResult>(async (db) => {
    const idx = db.users.findIndex((u) => u.username === cleanUsername);
    if (idx < 0) {
      await verifyPasswordAsync(currentPassword, DUMMY_SALT, DUMMY_HASH);
      return {
        result: {
          ok: false,
          error: 'Credenciales inválidas o cuenta no encontrada.',
          status: 401,
        },
        changed: false,
      };
    }

    const existingRec = db.users[idx];
    const authorizedBySession =
      Boolean(input.authenticatedUserId) && input.authenticatedUserId === existingRec.id;
    const authorizedByPassword =
      currentPassword.length > 0 &&
      (await verifyPasswordAsync(
        currentPassword,
        existingRec.passwordSalt,
        existingRec.passwordHash
      ));

    if (!authorizedBySession && !authorizedByPassword) {
      return {
        result: {
          ok: false,
          error: 'La contraseña actual no es correcta.',
          status: 401,
        },
        changed: false,
      };
    }

    db.users[idx] = {
      ...existingRec,
      passwordSalt: newSalt,
      passwordHash: newHash,
    };
    return {
      result: { ok: true, record: db.users[idx] },
      changed: true,
    };
  });
}

export async function getUserRecordById(userId: string): Promise<StoredAccountRecord | null> {
  if (!USER_ID_PATTERN.test(userId)) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('kairos_users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        return mapRowToRecord(data as Record<string, unknown>);
      }
      if (!error && !data) {
        return null;
      }
    } catch {
      if (IS_VERCEL) return null;
    }
  }

  const db = await ensureLocalDbLoaded();
  return db.users.find((u) => u.id === userId) ?? null;
}

export interface AllowedUserStatePatch {
  displayName?: string;
  onboardingCompleted?: boolean;
  profile?: UserProfile | null;
  routine?: UserRoutine | null;
  sessions?: WorkoutSession[];
  customExercises?: ExerciseCatalogItem[];
  audioSettings?: AudioSettings;
  activeWorkout?: ActiveWorkoutDraft | null;
}

function sanitizeAudioSettings(raw: AudioSettings | undefined): AudioSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const gain = Number(raw.gainPercent);
  const validProfile =
    raw.profile === 'minimal' || raw.profile === 'boxing' || raw.profile === 'tactical'
      ? raw.profile
      : 'minimal';
  return {
    gainPercent: Number.isFinite(gain) ? Math.max(0, Math.min(200, Math.round(gain))) : 115,
    profile: validProfile,
    vibrationEnabled: Boolean(raw.vibrationEnabled),
  };
}

export async function updateUserStateById(
  userId: string,
  patch: AllowedUserStatePatch
): Promise<StoredAccountRecord | null> {
  if (!USER_ID_PATTERN.test(userId)) return null;

  const cleanedDisplayName =
    typeof patch.displayName === 'string' && patch.displayName.trim()
      ? patch.displayName.trim().slice(0, 80)
      : undefined;

  const cleanedRoutine =
    patch.routine && Array.isArray(patch.routine.days)
      ? {
          ...patch.routine,
          name: String(patch.routine.name || 'Mi Rutina').slice(0, 100),
          days: cleanAllRoutineExercises(patch.routine.days.slice(0, 31)).cleanedDays,
        }
      : patch.routine;

  const cleanedActiveWorkout = patch.activeWorkout
    ? cleanActiveWorkoutExercises(patch.activeWorkout).activeWorkout
    : patch.activeWorkout;

  const compactedSessions = Array.isArray(patch.sessions)
    ? patch.sessions.slice(0, 2000).map(compactSessionForStorage)
    : undefined;

  const cleanedCustomExercises = Array.isArray(patch.customExercises)
    ? patch.customExercises.slice(0, 500)
    : undefined;

  const cleanedAudio = sanitizeAudioSettings(patch.audioSettings);

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const updatePayload: Record<string, unknown> = {};
      if (cleanedDisplayName) {
        updatePayload.display_name = cleanedDisplayName;
      }
      if (typeof patch.onboardingCompleted === 'boolean') {
        updatePayload.onboarding_completed = patch.onboardingCompleted;
      }
      if (patch.profile !== undefined) updatePayload.profile = patch.profile;
      if (patch.routine !== undefined) updatePayload.routine = cleanedRoutine;
      if (compactedSessions !== undefined) updatePayload.sessions = compactedSessions;
      if (cleanedCustomExercises !== undefined) updatePayload.custom_exercises = cleanedCustomExercises;
      if (cleanedAudio !== undefined) updatePayload.audio_settings = cleanedAudio;
      if (patch.activeWorkout !== undefined) updatePayload.active_workout = cleanedActiveWorkout;

      if (Object.keys(updatePayload).length === 0) {
        return getUserRecordById(userId);
      }

      const { data, error } = await supabase
        .from('kairos_users')
        .update(updatePayload)
        .eq('id', userId)
        .select('*')
        .maybeSingle();

      if (!error && data) {
        return mapRowToRecord(data as Record<string, unknown>);
      }
      if (error) {
        console.error('[Supabase Update Error]:', error.code, error.message);
        if (IS_VERCEL) return null;
      }
    } catch (err) {
      console.error('[Supabase Update Exception]:', err instanceof Error ? err.message : 'unknown');
      if (IS_VERCEL) return null;
    }
  }

  return withLocalDbMutation((db) => {
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx < 0) return { result: null, changed: false };

    const current = db.users[idx];
    const updated: StoredAccountRecord = {
      ...current,
      displayName: cleanedDisplayName ?? current.displayName,
      onboardingCompleted:
        typeof patch.onboardingCompleted === 'boolean'
          ? patch.onboardingCompleted
          : current.onboardingCompleted,
      profile: patch.profile !== undefined ? patch.profile : current.profile,
      routine: patch.routine !== undefined ? (cleanedRoutine ?? null) : current.routine,
      sessions: compactedSessions !== undefined ? compactedSessions : current.sessions,
      customExercises:
        cleanedCustomExercises !== undefined ? cleanedCustomExercises : current.customExercises,
      audioSettings: cleanedAudio !== undefined ? cleanedAudio : current.audioSettings,
      activeWorkout:
        patch.activeWorkout !== undefined ? (cleanedActiveWorkout ?? null) : current.activeWorkout,
    };

    db.users[idx] = updated;
    return { result: updated, changed: true };
  });
}
