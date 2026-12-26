import { NextRequest, NextResponse } from 'next/server';
import {
  AllowedUserStatePatch,
  extractPublicSnapshot,
  getUserRecordById,
  SESSION_COOKIE_NAME,
  updateUserStateById,
  verifySignedToken,
} from '@/lib/serverDb';

const MAX_STATE_PAYLOAD_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

async function resolveAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerId = await verifySignedToken(authHeader.slice(7).trim());
    if (bearerId) return bearerId;
  }
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySignedToken(cookieToken);
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, private, must-revalidate',
};

export async function GET(req: NextRequest) {
  const userId = await resolveAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }
  const record = await getUserRecordById(userId);
  if (!record) {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }
  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      snapshot: extractPublicSnapshot(record),
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function PUT(req: NextRequest) {
  const userId = await resolveAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json(
      { ok: false, error: 'Sesión no válida.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const contentLength = Number(req.headers.get('content-length') || '0');
  if (contentLength > MAX_STATE_PAYLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'El respaldo excede el tamaño máximo permitido (5 MB).' },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  let rawText = '';
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'No se pudo leer el cuerpo de la solicitud.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_STATE_PAYLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'El respaldo excede el tamaño máximo permitido (5 MB).' },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Formato JSON inválido.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return NextResponse.json(
      { ok: false, error: 'Carga de datos inválida.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  // Strict allowlist prevents mass assignment (cannot modify id, username, passwordHash, etc.)
  const body = raw as Record<string, unknown>;
  const patch: AllowedUserStatePatch = {};
  if (typeof body.displayName === 'string') patch.displayName = body.displayName;
  if (typeof body.onboardingCompleted === 'boolean') {
    patch.onboardingCompleted = body.onboardingCompleted;
  }
  if (body.profile === null || (typeof body.profile === 'object' && !Array.isArray(body.profile))) {
    patch.profile = body.profile as AllowedUserStatePatch['profile'];
  }
  if (body.routine === null || (typeof body.routine === 'object' && !Array.isArray(body.routine))) {
    patch.routine = body.routine as AllowedUserStatePatch['routine'];
  }
  if (Array.isArray(body.sessions)) {
    patch.sessions = body.sessions as AllowedUserStatePatch['sessions'];
  }
  if (Array.isArray(body.customExercises)) {
    patch.customExercises = body.customExercises as AllowedUserStatePatch['customExercises'];
  }
  if (typeof body.audioSettings === 'object' && body.audioSettings !== null && !Array.isArray(body.audioSettings)) {
    patch.audioSettings = body.audioSettings as AllowedUserStatePatch['audioSettings'];
  }
  if (
    body.activeWorkout === null ||
    (typeof body.activeWorkout === 'object' && !Array.isArray(body.activeWorkout))
  ) {
    patch.activeWorkout = body.activeWorkout as AllowedUserStatePatch['activeWorkout'];
  }

  try {
    const updated = await updateUserStateById(userId, patch);
    if (!updated) {
      return NextResponse.json(
        { ok: false, error: 'Usuario no encontrado o error al guardar.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { ok: true, snapshot: extractPublicSnapshot(updated) },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Error al sincronizar tus datos.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
