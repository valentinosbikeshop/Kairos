import { NextRequest, NextResponse } from 'next/server';
import { AIRoutineInput, generateScientificRoutine } from '@/lib/aiRoutineEngine';

export const runtime = 'nodejs';

const VALID_EQUIPMENT = new Set<AIRoutineInput['equipment']>([
  'gym',
  'dumbbells_home',
  'calisthenics',
]);
const VALID_SCHEDULE = new Set<AIRoutineInput['scheduleType']>(['weekday', 'cyclic']);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<AIRoutineInput>;
    const rawDays = Number(body.daysPerWeek);
    const rawMins = Number(body.minutesPerSession);

    const routine = generateScientificRoutine({
      userPrompt: typeof body.userPrompt === 'string' ? body.userPrompt.slice(0, 1000) : '',
      daysPerWeek: Number.isFinite(rawDays) ? Math.max(2, Math.min(6, Math.round(rawDays))) : 3,
      minutesPerSession: Number.isFinite(rawMins)
        ? Math.max(25, Math.min(150, Math.round(rawMins)))
        : 60,
      equipment: body.equipment && VALID_EQUIPMENT.has(body.equipment) ? body.equipment : 'gym',
      scheduleType:
        body.scheduleType && VALID_SCHEDULE.has(body.scheduleType) ? body.scheduleType : 'weekday',
      profile: body.profile ?? null,
    });

    return NextResponse.json({
      ok: true,
      routine,
      engineUsed: 'kairos-scientific-deterministic',
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'No se pudo generar la rutina.' },
      { status: 500 }
    );
  }
}
