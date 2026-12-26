import { NextRequest, NextResponse } from 'next/server';
import {
  getUserRecordById,
  SESSION_COOKIE_NAME,
  verifySignedToken,
} from '@/lib/serverDb';

const ALLOWED_SOURCES = new Set([
  'apple_health',
  'huawei_health',
  'xiaomi_fitness',
  'google_health_connect',
  'ble_live',
]);

interface HealthSyncPayload {
  source?: unknown;
  deviceName?: unknown;
  heartRateAverage?: unknown;
  heartRateMax?: unknown;
  currentBpm?: unknown;
  activeCaloriesBurned?: unknown;
  totalDurationSeconds?: unknown;
  samples?: unknown;
}

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, private' };

function clampNumber(val: unknown, min: number, max: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(min, Math.min(max, n));
}

async function resolveAuthenticatedUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerId = await verifySignedToken(authHeader.slice(7).trim());
    if (bearerId) return bearerId;
  }
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySignedToken(cookieToken);
}

export async function POST(req: NextRequest) {
  try {
    const userId = await resolveAuthenticatedUserId(req);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'No autenticado. Inicia sesión en KAIROS para sincronizar salud.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const user = await getUserRecordById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Usuario no encontrado en la base de datos.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    let body: HealthSyncPayload;
    try {
      body = (await req.json()) as HealthSyncPayload;
    } catch {
      return NextResponse.json(
        { success: false, error: 'Formato JSON inválido.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (!body || typeof body.source !== 'string' || !ALLOWED_SOURCES.has(body.source)) {
      return NextResponse.json(
        { success: false, error: 'Origen de telemetría de salud inválido.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const samplesCount = Array.isArray(body.samples)
      ? Math.min(body.samples.length, 10_000)
      : 0;
    const bpmCurrent = clampNumber(body.currentBpm, 0, 260);
    const bpmAvg = clampNumber(body.heartRateAverage, 0, 260) || bpmCurrent;
    const bpmMax = clampNumber(body.heartRateMax, 0, 260) || bpmCurrent;
    const calories = clampNumber(body.activeCaloriesBurned, 0, 15_000);
    const durationSeconds = clampNumber(body.totalDurationSeconds, 0, 86_400);
    const deviceName =
      typeof body.deviceName === 'string' && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 80)
        : 'Dispositivo de Salud';

    const syncedAt = new Date().toISOString();

    return NextResponse.json(
      {
        success: true,
        message: `Telemetría sincronizada exitosamente desde ${body.source}`,
        syncedAt,
        summary: {
          userId: user.id,
          username: user.username,
          source: body.source,
          deviceName,
          bpmAvg,
          bpmMax,
          calories,
          durationSeconds,
          sampleCount: samplesCount,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error interno al procesar sincronización de salud.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
