import { NextRequest, NextResponse } from 'next/server';
import {
  createSignedToken,
  extractPublicSnapshot,
  registerAccount,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from '@/lib/serverDb';

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

export async function POST(req: NextRequest) {
  let body: { username?: unknown; displayName?: unknown; password?: unknown };
  try {
    body = (await req.json()) as {
      username?: unknown;
      displayName?: unknown;
      password?: unknown;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Solicitud inválida.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const res = await registerAccount({
      username: typeof body?.username === 'string' ? body.username : '',
      displayName: typeof body?.displayName === 'string' ? body.displayName : '',
      password: typeof body?.password === 'string' ? body.password : '',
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
      { ok: true, token, snapshot },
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
      { ok: false, error: 'No se pudo crear la cuenta. Intenta de nuevo.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
