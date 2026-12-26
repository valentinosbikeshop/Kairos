import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { NextResponse } from 'next/server';
import {
  parseRoutineFromExtractedText,
  RoutineExtractionResult,
} from '@/lib/routineFileExtractor';
import { resolveExerciseIntelligently } from '@/lib/exerciseClassifierEngine';
import {
  generateWithGeminiCascade,
  hasGeminiApiKey,
  parseCleanJsonFromAi,
} from '@/lib/geminiClient';
import { inferWeekdayIndexFromText } from '@/lib/aiRoutineEngine';
import { toLocalDateKey, uid } from '@/lib/formatters';
import {
  RoutineDayPlan,
  RoutineExercisePrescription,
  RoutineScheduleType,
  TrainingMode,
} from '@/types/kairos';

export const runtime = 'nodejs';

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per file
const ALLOWED_MODES = new Set<TrainingMode>([
  'hypertrophy',
  'strength',
  'calisthenics',
  'hyrox',
  'cardio',
]);
const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/bmp',
]);

interface PdfTextItemLike {
  str?: string;
  transform?: number[];
  hasEOL?: boolean;
}

interface ExtractionMeta {
  extractionEngine: 'gemini' | 'local_parser';
  ocrEngine: 'gemini_vision' | 'tesseract_ocr' | 'pdf_text' | 'plain_text' | 'raw_text';
  modelUsed: string | null;
  status: string;
}

/**
 * Uses Gemini AI (via Anti-Saturation Cascade) to understand contextual routine notes,
 * extract performance loads (targetWeightKg), preserve all biomechanical and equipment details,
 * and cleanly separate adjacent workout sections without header contamination.
 */
async function extractStructuredRoutineWithGemini(
  rawText: string,
  fileName?: string
): Promise<{ result: RoutineExtractionResult; modelUsed: string | null } | null> {
  if (!hasGeminiApiKey()) return null;

  try {
    const prompt =
      `Eres el motor de análisis y extracción de entrenamientos de KAIROS (app de fitness y biomecánica avanzada).\n` +
      `Tu objetivo es transformar el texto sin formato provisto por el usuario (copiado de notas, WhatsApp, PDF o portapapeles) en una rutina estructurada y limpia.\n\n` +
      `REGLAS CRÍTICAS DE EXTRACCIÓN:\n` +
      `1. Nombres de ejercicios: Conserva SIEMPRE detalles biomecánicos y de equipamiento (ej: 'en máquina', 'con mancuernas', 'en polea', 'en smith', 'agarre neutro', 'unilateral', 'inclinado 30°'). NUNCA elimines estos modificadores del nombre.\n` +
      `2. Eliminación de RUIDO en el nombre: NUNCA dejes en el nombre cargas/pesos (ej: '120kg'), series/reps (ej: ': 2', '4x10'), ni nombres de secciones o días adyacentes (ej: '2. Espalda').\n` +
      `3. Cargas y Pesos (targetWeightKg): Si el texto indica el peso con el que entrena o levantó el usuario (ej: '120kg', '80kg', '40 lbs'), extráelo como número en 'targetWeightKg'.\n` +
      `4. Series y Repeticiones: Si el texto dice '120kg : 2' significa 2 series con 120kg. Extrae 'sets', 'repsNum', 'repRangeLabel', 'rir' ('0'|'1'|'2'|'3'), 'restSeconds'.\n` +
      `5. Agrupación por Días: Extrae TODOS los días presentes en el texto con TODOS sus ejercicios correspondientes. NUNCA dejes un día de entrenamiento con 'exercises: []' vacío.\n` +
      `6. Si los días son días de la semana (Lunes, Martes, Miércoles, Jueves, Viernes, Sábado, Domingo), pon "scheduleType": "weekday". Si son Día 1, Día 2, Torso, Pierna, etc., pon "scheduleType": "cyclic".\n\n` +
      `Texto a analizar:\n"""\n${rawText.slice(0, 8000)}\n"""\n\n` +
      `Responde ÚNICAMENTE un JSON con esta estructura exacta (sin markdown ni explicaciones adicionales):\n` +
      `{\n` +
      `  "routineName": "${(fileName || 'Rutina Personalizada').replace(/"/g, '')}",\n` +
      `  "scheduleType": "cyclic",\n` +
      `  "days": [\n` +
      `    {\n` +
      `      "label": "Día 1",\n` +
      `      "focusTitle": "Torso",\n` +
      `      "isRestDay": false,\n` +
      `      "primaryMode": "hypertrophy",\n` +
      `      "exercises": [\n` +
      `        {\n` +
      `          "name": "Press Plano en Máquina",\n` +
      `          "sets": 2,\n` +
      `          "repsNum": 10,\n` +
      `          "repRangeLabel": "8-10 reps",\n` +
      `          "rir": "2",\n` +
      `          "restSeconds": 105,\n` +
      `          "targetWeightKg": 120\n` +
      `        }\n` +
      `      ]\n` +
      `    }\n` +
      `  ]\n` +
      `}`;

    const aiRes = await generateWithGeminiCascade({
      prompt,
      tier: 'pro',
      temperature: 0.1,
      responseMimeType: 'application/json',
      cacheTtlMs: 30 * 60_000,
    });

    if (!aiRes.ok || !aiRes.text) return null;

    const parsedData = parseCleanJsonFromAi<{
      routineName?: string;
      scheduleType?: RoutineScheduleType;
      days?: Array<Record<string, unknown>>;
    }>(aiRes.text);

    if (!parsedData || !Array.isArray(parsedData.days) || parsedData.days.length === 0) {
      return null;
    }

    const localFallback = parseRoutineFromExtractedText(rawText, fileName);

    let days: RoutineDayPlan[] = parsedData.days.map((d, dIdx) => {
      const rawExercises = Array.isArray(d.exercises) ? (d.exercises as Array<Record<string, unknown>>) : [];
      const exercises: RoutineExercisePrescription[] = rawExercises.map((e) => {
        const rawMode = typeof e.mode === 'string' && ALLOWED_MODES.has(e.mode as TrainingMode)
          ? (e.mode as TrainingMode)
          : undefined;
        const exNameInput = typeof e.name === 'string' && e.name.trim() ? e.name.trim() : 'Ejercicio';
        const resolved = resolveExerciseIntelligently(exNameInput, rawMode);
        const setsNum = typeof e.sets === 'number' && Number.isFinite(e.sets) && e.sets > 0 ? Math.min(12, Math.round(e.sets)) : 3;
        const repsNum = typeof e.repsNum === 'number' && Number.isFinite(e.repsNum) && e.repsNum > 0 ? Math.min(200, Math.round(e.repsNum)) : 10;
        const rirStr = String(e.rir ?? '2');
        const restNum =
          typeof e.restSeconds === 'number' && Number.isFinite(e.restSeconds) && e.restSeconds > 0
            ? Math.min(480, Math.round(e.restSeconds))
            : resolved.defaultRestSeconds;
        const weightNum =
          typeof e.targetWeightKg === 'number' && Number.isFinite(e.targetWeightKg) && e.targetWeightKg > 0 && e.targetWeightKg <= 600
            ? e.targetWeightKg
            : undefined;

        return {
          catalogId: resolved.canonicalCatalogId,
          name: resolved.canonicalName || exNameInput,
          mode: rawMode || resolved.mode,
          muscleGroup: resolved.muscleGroup,
          deepProfile: resolved.deepProfile,
          sets: setsNum,
          repsNum,
          repRangeLabel:
            typeof e.repRangeLabel === 'string' && e.repRangeLabel.trim()
              ? e.repRangeLabel.trim()
              : `${repsNum} reps`,
          rir: (['0', '1', '2', '3', '4+'].includes(rirStr) ? rirStr : '2') as RoutineExercisePrescription['rir'],
          restSeconds: restNum,
          targetWeightKg: weightNum,
          note: typeof e.note === 'string' && e.note.trim() ? e.note.trim() : undefined,
        };
      });

      const isRest = Boolean(d.isRestDay);
      if (!isRest && exercises.length === 0 && localFallback.routine.days[dIdx]?.exercises?.length) {
        exercises.push(...localFallback.routine.days[dIdx].exercises);
      }

      const labelStr =
        typeof d.label === 'string' && d.label.trim() ? d.label.trim() : `Día ${dIdx + 1}`;
      const focusStr =
        typeof d.focusTitle === 'string' && d.focusTitle.trim()
          ? d.focusTitle.trim()
          : isRest
            ? 'Descanso'
            : 'Entrenamiento';
      const inferredWd =
        inferWeekdayIndexFromText(labelStr) ?? inferWeekdayIndexFromText(focusStr);
      const primaryMode =
        typeof d.primaryMode === 'string' && ALLOWED_MODES.has(d.primaryMode as TrainingMode)
          ? (d.primaryMode as TrainingMode)
          : exercises[0]?.mode || 'hypertrophy';

      return {
        id: uid('rday'),
        label: labelStr,
        weekdayIndex: inferredWd,
        focusTitle: focusStr,
        isRestDay: isRest && exercises.length === 0,
        primaryMode,
        estimatedMinutes: isRest && exercises.length === 0 ? 0 : Math.max(35, exercises.length * 10),
        exercises,
      };
    });

    const hasPopulatedDays = days.some((d) => d.exercises.length > 0);
    if (hasPopulatedDays) {
      days = days.filter((d) => d.exercises.length > 0 || d.isRestDay);
      if (parsedData.scheduleType !== 'weekday') {
        days = days.map((d, idx) => ({
          ...d,
          label: inferWeekdayIndexFromText(d.label) !== undefined ? d.label : `Día ${idx + 1}`,
        }));
      }
    }

    const weekdayCount = days.filter((d) => d.weekdayIndex !== undefined).length;
    const resolvedScheduleType: RoutineScheduleType =
      weekdayCount >= 2 ? 'weekday' : parsedData.scheduleType === 'weekday' ? 'weekday' : 'cyclic';

    const activeDaysCount = days.filter((d) => !d.isRestDay && d.exercises.length > 0).length;
    const totalExercisesCount = days.reduce((acc, d) => acc + d.exercises.length, 0);

    if (
      localFallback.totalExercisesCount > totalExercisesCount &&
      localFallback.activeDaysCount >= activeDaysCount
    ) {
      return { result: localFallback, modelUsed: null };
    }

    return {
      result: {
        routine: {
          id: uid('rtn'),
          name:
            typeof parsedData.routineName === 'string' && parsedData.routineName.trim()
              ? parsedData.routineName.trim()
              : fileName || 'Rutina Personalizada',
          scheduleType: resolvedScheduleType,
          source: 'manual',
          createdAtIso: new Date().toISOString(),
          cycleAnchorDateKey: toLocalDateKey(),
          cycleOffsetDays: 0,
          adaptedOverride: null,
          days,
        },
        detectedScheduleType: resolvedScheduleType,
        activeDaysCount,
        totalExercisesCount,
        warnings: [],
      },
      modelUsed: aiRes.modelUsed,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts text from a PDF buffer preserving horizontal table rows via Y-coordinate grouping.
 * Server-side dynamic import keeps `unpdf` completely out of client bundles.
 */
async function extractStructuredTextFromPdf(buffer: Buffer): Promise<string> {
  const { getDocumentProxy, extractText } = await import('unpdf');
  const uint8 = new Uint8Array(buffer);

  try {
    const pdf = await getDocumentProxy(uint8);
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const items = (content.items ?? []) as PdfTextItemLike[];

      const rows: { y: number; cells: { x: number; text: string }[] }[] = [];

      for (const item of items) {
        const text = (item.str ?? '').trim();
        if (!text) continue;
        const x = item.transform ? item.transform[4] ?? 0 : 0;
        const y = item.transform ? item.transform[5] ?? 0 : 0;

        let targetRow = rows.find((r) => Math.abs(r.y - y) <= 4.5);
        if (!targetRow) {
          targetRow = { y, cells: [] };
          rows.push(targetRow);
        }
        targetRow.cells.push({ x, text });
      }

      rows.sort((a, b) => b.y - a.y);

      const lines = rows.map((row) => {
        row.cells.sort((a, b) => a.x - b.x);
        return row.cells.map((c) => c.text).join('   ');
      });

      if (lines.length > 0) {
        pageTexts.push(lines.join('\n'));
      }
    }

    const combined = pageTexts.join('\n\n').trim();
    if (combined.length >= 15) {
      return combined;
    }
  } catch {
    // Fallback to standard extractText below
  }

  const fallback = await extractText(new Uint8Array(buffer), { mergePages: true });
  return typeof fallback.text === 'string' ? fallback.text : '';
}

/**
 * Extracts text from an image buffer using Gemini Vision (if GEMINI_API_KEY is set)
 * or local Spanish+English OCR via tesseract.js (server-side dynamic import only).
 */
async function extractTextFromImageBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<{ text: string; ocrEngine: 'gemini_vision' | 'tesseract_ocr' }> {
  const safeMime = ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : 'image/png';

  if (hasGeminiApiKey()) {
    try {
      const base64Data = buffer.toString('base64');
      const aiRes = await generateWithGeminiCascade({
        prompt:
          'Extrae exactamente la rutina de entrenamiento de esta imagen en texto plano línea por línea, manteniendo todos los días (ej. Lunes, Día 1, Torso, Pierna) y cada ejercicio con sus series, repeticiones y kilos (ej. Press Militar 4x8-10 60kg). No agregues comentarios extra.',
        tier: 'vision',
        temperature: 0.1,
        inlineImage: {
          mimeType: safeMime,
          base64Data,
        },
        cacheTtlMs: 30 * 60_000,
      });

      if (aiRes.ok && aiRes.text && aiRes.text.length >= 10) {
        return { text: aiRes.text, ocrEngine: 'gemini_vision' };
      }
    } catch {
      // Fallback seamlessly to local Tesseract OCR
    }
  }

  const isVercel = Boolean(process.env.VERCEL || process.env.NEXT_PUBLIC_VERCEL_ENV);
  const cacheDir = isVercel
    ? path.join('/tmp', 'ocr-cache')
    : path.join(os.tmpdir(), 'kairos-ocr-cache');
  try {
    await fs.mkdir(cacheDir, { recursive: true });
  } catch {
    // Ignore if directory already exists or read-only
  }

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(['spa', 'eng'], 1, {
    cachePath: cacheDir,
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(buffer);
    return { text: text ?? '', ocrEngine: 'tesseract_ocr' };
  } finally {
    await worker.terminate();
  }
}

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || '';

    // Allow re-parsing edited raw text directly
    if (contentType.includes('application/json')) {
      const body = (await req.json()) as { rawText?: string; fileName?: string };
      const rawText = (body.rawText ?? '').trim().slice(0, 20000);
      if (!rawText) {
        return NextResponse.json(
          { ok: false, error: 'El texto para analizar está vacío.' },
          { status: 400 }
        );
      }

      const geminiExtract = await extractStructuredRoutineWithGemini(rawText, body.fileName);
      const parsed =
        geminiExtract && geminiExtract.result.totalExercisesCount > 0
          ? geminiExtract.result
          : parseRoutineFromExtractedText(rawText, body.fileName);

      const usedGemini = Boolean(geminiExtract?.modelUsed && geminiExtract.result.totalExercisesCount > 0);
      const aiMeta: ExtractionMeta = {
        extractionEngine: usedGemini ? 'gemini' : 'local_parser',
        ocrEngine: 'raw_text',
        modelUsed: usedGemini ? geminiExtract!.modelUsed : null,
        status: usedGemini
          ? 'gemini_ok'
          : hasGeminiApiKey()
            ? 'local_fallback'
            : 'missing_key',
      };

      return NextResponse.json({
        ok: true,
        extractedText: rawText,
        ...parsed,
        aiMeta,
      });
    }

    const formData = await req.formData();
    const uploadedEntries = formData.getAll('files');
    const singleFile = formData.get('file');
    const files: File[] = [];

    for (const item of uploadedEntries) {
      if (item instanceof File) files.push(item);
    }
    if (files.length === 0 && singleFile instanceof File) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Selecciona al menos una imagen o archivo PDF.' },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { ok: false, error: `Máximo ${MAX_FILES} archivos por importación.` },
        { status: 400 }
      );
    }

    const textChunks: string[] = [];
    const primaryFileName = files[0].name;
    let ocrEngineUsed: ExtractionMeta['ocrEngine'] = 'plain_text';

    for (const file of files) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { ok: false, error: `El archivo "${file.name}" supera el límite de 15 MB.` },
          { status: 413 }
        );
      }

      const arrayBuf = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const lowerName = (file.name || '').toLowerCase();
      const mime = (file.type || '').toLowerCase();

      if (mime.includes('pdf') || lowerName.endsWith('.pdf')) {
        ocrEngineUsed = 'pdf_text';
        const pdfText = await extractStructuredTextFromPdf(buffer);
        if (pdfText.trim().length > 0) {
          textChunks.push(pdfText);
        }
      } else if (
        mime.startsWith('image/') ||
        /\.(png|jpe?g|webp|bmp|gif|heic)$/i.test(lowerName)
      ) {
        const ocr = await extractTextFromImageBuffer(buffer, mime || 'image/png');
        ocrEngineUsed = ocr.ocrEngine;
        if (ocr.text.trim().length > 0) {
          textChunks.push(ocr.text);
        }
      } else {
        ocrEngineUsed = 'plain_text';
        textChunks.push(buffer.toString('utf-8'));
      }
    }

    const combinedText = textChunks.join('\n\n').trim();
    if (!combinedText) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'No se pudo leer texto legible del archivo. Si es un PDF escaneado oscuro, prueba subiendo una captura de pantalla nítida.',
        },
        { status: 422 }
      );
    }

    const geminiExtract = await extractStructuredRoutineWithGemini(combinedText, primaryFileName);
    const parsed =
      geminiExtract && geminiExtract.result.totalExercisesCount > 0
        ? geminiExtract.result
        : parseRoutineFromExtractedText(combinedText, primaryFileName);

    const usedGemini = Boolean(geminiExtract?.modelUsed && geminiExtract.result.totalExercisesCount > 0);
    const aiMeta: ExtractionMeta = {
      extractionEngine: usedGemini ? 'gemini' : 'local_parser',
      ocrEngine: ocrEngineUsed,
      modelUsed: usedGemini ? geminiExtract!.modelUsed : null,
      status: usedGemini
        ? 'gemini_ok'
        : hasGeminiApiKey()
          ? 'local_fallback'
          : 'missing_key',
    };

    return NextResponse.json({
      ok: true,
      extractedText: combinedText,
      ...parsed,
      aiMeta,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error inesperado al analizar el archivo.';
    return NextResponse.json(
      { ok: false, error: `No se pudo procesar el archivo: ${msg}` },
      { status: 500 }
    );
  }
}
