import { NextRequest, NextResponse } from 'next/server';
import {
  createSignedToken,
  extractPublicSnapshot,
  resetAccountPassword,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  verifySignedToken,
} from '@/lib/serverDb';

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

async function resolveSessionUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerId = await verifySignedToken(authHeader.slice(7).trim());
    if (bearerId) return bearerId;
  }
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySignedToken(cookieToken);
}

export async function POST(req: NextRequest) {
  let body: {
    username?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
  };
  try {
    body = (await req.json()) as {
      username?: unknown;
      currentPassword?: unknown;
      newPassword?: unknown;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Solicitud inválida.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const authenticatedUserId = await resolveSessionUserId(req);

    const res = await resetAccountPassword({
      username: typeof body?.username === 'string' ? body.username : '',
      currentPassword:
        typeof body?.currentPassword === 'string' ? body.currentPassword : undefined,
      authenticatedUserId,
      newPassword: typeof body?.newPassword === 'string' ? body.newPassword : '',
      clientIp: getClientIp(req),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error },
        { status: res.status || 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const token = await createSignedToken(res.record.id);
    const snapshot = extractPublicSnapshot(res.record);

    const response = NextResponse.json(
      {
        ok: true,
        token,
        snapshot,
        message: 'Contraseña actualizada con éxito.',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'No se pudo actualizar la contraseña. Intenta de nuevo.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
