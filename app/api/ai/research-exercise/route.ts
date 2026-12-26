import { NextRequest, NextResponse } from 'next/server';
import {
  applyGripAndVariantModifiers,
  resolveExerciseIntelligently,
  synthesizeExerciseDeepProfile,
} from '@/lib/exerciseClassifierEngine';
import {
  generateWithGeminiCascade,
  hasGeminiApiKey,
  parseCleanJsonFromAi,
} from '@/lib/geminiClient';
import {
  ExerciseDeepProfile,
  ExerciseGripVariant,
  MovementPatternType,
  TrainingMode,
} from '@/types/kairos';

export const runtime = 'nodejs';

const VALID_MODES = new Set<TrainingMode>([
  'hypertrophy',
  'strength',
  'calisthenics',
  'hyrox',
  'cardio',
]);

const VALID_PATTERNS = new Set<MovementPatternType>([
  'Empuje Horizontal',
  'Empuje Vertical',
  'Tracción Horizontal',
  'Tracción Vertical',
  'Dominante de Rodilla',
  'Dominante de Cadera',
  'Aislamiento',
  'Core',
  'Cardio',
  'Híbrido / Funcional',
  'Isométrico de Palanca',
]);

const VALID_MECHANICS = new Set<ExerciseDeepProfile['mechanicType']>([
  'Compuesto',
  'Aislamiento',
  'Isométrico',
  'Compuesto Multiarticular',
  'Aislamiento Monoarticular',
  'Isométrico Estático',
  'Metabólico / Cíclico',
]);

const VALID_RESISTANCE = new Set<ExerciseDeepProfile['resistanceProfile']>([
  'Pico en Estiramiento (Lengthened)',
  'Pico en Contracción (Shortened)',
  'Rango Medio (Mid-Range)',
  'Estiramiento (Posición Elongada)',
  'Acortamiento (Contracción Pico)',
  'Rango Medio',
  'Constante / Lineal',
]);

const VALID_STRESS = new Set<'Bajo' | 'Moderado' | 'Alto'>(['Bajo', 'Moderado', 'Alto']);

function cleanStringList(val: unknown, max = 6): string[] | null {
  if (!Array.isArray(val)) return null;
  const cleaned = val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((s) => s.length > 0 && s.length <= 120)
    .slice(0, max);
  return cleaned.length > 0 ? cleaned : null;
}

export interface ResearchAiMeta {
  usedGemini: boolean;
  status:
    | 'gemini_ok'
    | 'missing_key'
    | 'invalid_key'
    | 'rate_limited'
    | 'timeout'
    | 'provider_error'
    | 'fallback';
  modelUsed: string | null;
  reason?: string;
}

export async function POST(req: NextRequest) {
  let rawName = '';
  let requestedMode: TrainingMode | undefined;
  let requestedGrip: ExerciseGripVariant | undefined;

  try {
    const body = (await req.json()) as {
      exerciseName?: string;
      mode?: TrainingMode;
      gripVariant?: ExerciseGripVariant;
    };

    rawName = (body.exerciseName || '').trim().slice(0, 140);
    if (body.mode && VALID_MODES.has(body.mode)) {
      requestedMode = body.mode;
    }
    requestedGrip = body.gripVariant;

    if (!rawName) {
      return NextResponse.json(
        { ok: false, error: 'Nombre de ejercicio requerido para la investigación biomecánica.' },
        { status: 400 }
      );
    }

    const classification = resolveExerciseIntelligently(rawName, requestedMode);
    // CRITICAL: pass rawName into applyGripAndVariantModifiers & baseline so equipment/grip modifiers
    // like "en polea", "con barra Z", "agarre supino", "unilateral" are NEVER erased!
    const synthesizedFromRaw = synthesizeExerciseDeepProfile(
      rawName,
      classification.mode,
      classification.isCanonicalMatch ? classification.canonicalCatalogId : undefined,
      requestedGrip
    );
    const baselineProfile = applyGripAndVariantModifiers(
      {
        ...synthesizedFromRaw,
        equipmentType: classification.deepProfile.equipmentType || synthesizedFromRaw.equipmentType,
        primaryMuscles: classification.deepProfile.primaryMuscles,
        secondaryMuscles: classification.deepProfile.secondaryMuscles,
        stabilizerMuscles: classification.deepProfile.stabilizerMuscles,
        movementPattern: classification.deepProfile.movementPattern,
        mechanicType: classification.deepProfile.mechanicType,
        resistanceProfile: classification.deepProfile.resistanceProfile,
        jointStress: classification.deepProfile.jointStress,
        recoveryHours: classification.deepProfile.recoveryHours,
        optimalRepRange: classification.deepProfile.optimalRepRange,
        biomechanicalCue: classification.deepProfile.biomechanicalCue,
      },
      rawName,
      classification.mode,
      requestedGrip
    );

    const nowIso = new Date().toISOString();
    let enrichedProfile: ExerciseDeepProfile = {
      ...baselineProfile,
      isAiResearched: false,
      researchSource: 'catalog_scientific',
      researchedAt: nowIso,
      researchedAtIso: nowIso,
    };

    let aiMeta: ResearchAiMeta;

    if (!hasGeminiApiKey()) {
      aiMeta = {
        usedGemini: false,
        status: 'missing_key',
        modelUsed: null,
        reason:
          'GEMINI_API_KEY no configurada en el servidor. Se aplicó la clasificación biomecánica local de KAIROS (revisable manualmente).',
      };
    } else {
      const prompt = `Eres el motor de investigación biomecánica y fisiológica de KAIROS.
Analiza EXACTAMENTE este ejercicio tal como lo escribió el atleta (conservando equipamiento, agarre, inclinación y unilateralidad): "${rawName}" (referencia de catálogo: "${classification.canonicalName || rawName}", modalidad: ${classification.mode}).
No confundas abducción (glúteo medio/menor) con aducción (aductores), ni curl femoral (isquiosurales) con curl de bíceps, ni elevación de talones en prensa (gastrocnemio/sóleo) con prensa de cuádriceps, ni plancha lateral (oblicuos/core) con vuelos laterales (deltoides), ni curl inverso/muñeca (braquiorradial/antebrazo) con bíceps/tríceps.
Devuelve EXCLUSIVAMENTE un objeto JSON válido (sin bloques markdown \`\`\`json) con esta estructura exacta en español:
{
  "primaryMuscles": ["Músculo Agonista Principal con porción anatómica exacta"],
  "secondaryMuscles": ["Músculo Sinergista Necesario 1", "Músculo Sinergista Necesario 2"],
  "stabilizerMuscles": ["Músculo Estabilizador 1", "Músculo Estabilizador 2"],
  "movementPattern": "Empuje Horizontal" | "Empuje Vertical" | "Tracción Horizontal" | "Tracción Vertical" | "Dominante de Rodilla" | "Dominante de Cadera" | "Aislamiento" | "Core" | "Cardio" | "Híbrido / Funcional" | "Isométrico de Palanca",
  "mechanicType": "Compuesto" | "Aislamiento" | "Isométrico" | "Compuesto Multiarticular" | "Aislamiento Monoarticular" | "Isométrico Estático" | "Metabólico / Cíclico",
  "resistanceProfile": "Pico en Estiramiento (Lengthened)" | "Pico en Contracción (Shortened)" | "Rango Medio (Mid-Range)" | "Constante / Lineal",
  "equipmentType": "Barra" | "Barra Z (Angulada)" | "Mancuernas" | "Polea / Cable" | "Polea con Cuerda" | "Máquina" | "Multipower / Smith" | "Peso Corporal" | "Kettlebell / Libre" | "Balón Medicinal" | "Trineo / Sled" | "Ergo / Cardio",
  "sfrScore": 8,
  "cnsFatigueIndex": 6,
  "localFatigueIndex": 8,
  "jointStress": {
    "level": "Bajo" | "Moderado" | "Alto",
    "joints": ["Articulación 1", "Articulación 2"]
  },
  "recoveryHours": 48,
  "optimalRepRange": "8–12 reps",
  "biomechanicalCue": "Directiva biomecánica concisa de ejecución, plano articular y control excéntrico.",
  "fatigueCoefficient": 1.15
}`;

      const aiRes = await generateWithGeminiCascade({
        prompt,
        tier: 'pro',
        temperature: 0.12,
        maxOutputTokens: 700,
        responseMimeType: 'application/json',
        cacheTtlMs: 24 * 60 * 60_000,
      });

      const parsed = parseCleanJsonFromAi<Partial<ExerciseDeepProfile>>(aiRes.text);
      const primary = cleanStringList(parsed?.primaryMuscles, 4);

      if (aiRes.ok && parsed && primary) {
        const secondary = cleanStringList(parsed.secondaryMuscles, 5);
        const stabilizers = cleanStringList(parsed.stabilizerMuscles, 4);
        const joints = cleanStringList(parsed.jointStress?.joints, 4);
        const validRecovery = [24, 36, 48, 72].includes(Number(parsed.recoveryHours))
          ? (Number(parsed.recoveryHours) as 24 | 36 | 48 | 72)
          : baselineProfile.recoveryHours;

        const validStressLevel =
          parsed.jointStress?.level && VALID_STRESS.has(parsed.jointStress.level)
            ? parsed.jointStress.level
            : baselineProfile.jointStress.level;

        const validatedFromAi: ExerciseDeepProfile = {
          primaryMuscles: primary,
          secondaryMuscles: secondary || baselineProfile.secondaryMuscles,
          stabilizerMuscles: stabilizers || baselineProfile.stabilizerMuscles,
          movementPattern:
            parsed.movementPattern && VALID_PATTERNS.has(parsed.movementPattern)
              ? parsed.movementPattern
              : baselineProfile.movementPattern,
          mechanicType:
            parsed.mechanicType && VALID_MECHANICS.has(parsed.mechanicType)
              ? parsed.mechanicType
              : baselineProfile.mechanicType,
          resistanceProfile:
            parsed.resistanceProfile && VALID_RESISTANCE.has(parsed.resistanceProfile)
              ? parsed.resistanceProfile
              : baselineProfile.resistanceProfile,
          equipmentType:
            typeof parsed.equipmentType === 'string' && parsed.equipmentType.trim().length > 0
              ? parsed.equipmentType.trim().slice(0, 60)
              : baselineProfile.equipmentType,
          sfrScore: Math.max(1, Math.min(10, Math.round(Number(parsed.sfrScore) || baselineProfile.sfrScore))),
          cnsFatigueIndex: Math.max(
            1,
            Math.min(10, Math.round(Number(parsed.cnsFatigueIndex) || baselineProfile.cnsFatigueIndex))
          ),
          localFatigueIndex: Math.max(
            1,
            Math.min(10, Math.round(Number(parsed.localFatigueIndex) || baselineProfile.localFatigueIndex))
          ),
          jointStress: {
            level: validStressLevel,
            joints: joints || baselineProfile.jointStress.joints,
          },
          recoveryHours: validRecovery,
          optimalRepRange:
            typeof parsed.optimalRepRange === 'string' && parsed.optimalRepRange.trim().length > 0
              ? parsed.optimalRepRange.trim().slice(0, 50)
              : baselineProfile.optimalRepRange,
          biomechanicalCue:
            typeof parsed.biomechanicalCue === 'string' && parsed.biomechanicalCue.trim().length > 0
              ? parsed.biomechanicalCue.trim().slice(0, 320)
              : baselineProfile.biomechanicalCue,
          fatigueCoefficient: Math.max(
            0.5,
            Math.min(2.2, Number(parsed.fatigueCoefficient) || baselineProfile.fatigueCoefficient)
          ),
          gripVariant: baselineProfile.gripVariant,
          variantAnalysisNote: baselineProfile.variantAnalysisNote,
          isAiResearched: true,
          researchSource: 'ai_deep_research',
          researchedAt: nowIso,
          researchedAtIso: nowIso,
        };

        enrichedProfile = validatedFromAi;
        aiMeta = {
          usedGemini: true,
          status: 'gemini_ok',
          modelUsed: aiRes.modelUsed,
        };
      } else {
        aiMeta = {
          usedGemini: false,
          status: aiRes.errorCode || 'fallback',
          modelUsed: null,
          reason:
            aiRes.error ||
            'La respuesta de Gemini no pudo validarse. Se aplicó la clasificación biomecánica local de KAIROS.',
        };
      }
    }

    return NextResponse.json({
      ok: true,
      classification: {
        ...classification,
        muscleGroup:
          enrichedProfile.primaryMuscles[0]?.split('(')[0]?.trim() || classification.muscleGroup,
        biomechanicalCue: enrichedProfile.biomechanicalCue,
        movementPattern: enrichedProfile.movementPattern,
        deepProfile: enrichedProfile,
      },
      deepProfile: enrichedProfile,
      aiMeta,
    });
  } catch {
    const safeName = rawName || 'Ejercicio';
    const fallbackClassification = resolveExerciseIntelligently(safeName, requestedMode);
    const nowIso = new Date().toISOString();
    const fallbackProfile: ExerciseDeepProfile = {
      ...fallbackClassification.deepProfile,
      isAiResearched: false,
      researchSource: 'catalog_scientific',
      researchedAt: nowIso,
      researchedAtIso: nowIso,
    };
    return NextResponse.json({
      ok: true,
      classification: {
        ...fallbackClassification,
        deepProfile: fallbackProfile,
      },
      deepProfile: fallbackProfile,
      aiMeta: {
        usedGemini: false,
        status: 'fallback',
        modelUsed: null,
        reason: 'Error inesperado al consultar el servidor. Se usó el motor biomecánico local.',
      } satisfies ResearchAiMeta,
    });
  }
}
