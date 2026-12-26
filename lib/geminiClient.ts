/**
 * KAIROS High-Power Anti-Saturation Gemini AI Engine
 * --------------------------------------------------
 * Guarantees reliable availability and honest status reporting:
 * 1. Multi-Model Cascade: Orders models for snappy latency and automatic failover
 *    on HTTP 429 (rate limit), 503 (overload), 404/400 (model unsupported), or timeout.
 * 2. Fast-Fail Auth Guard: Immediately aborts the cascade on HTTP 401/403 (invalid API key)
 *    instead of burning retries across every model in the ladder.
 * 3. Secure Header Auth: Sends GEMINI_API_KEY via `x-goog-api-key` header (never in URL).
 * 4. Concurrency Semaphore, Sliding-Window Rate Limiter, In-Flight Deduplication & LRU Cache.
 * 5. Strict AbortController Timeouts: Ensures the UI never hangs.
 */

export type GeminiPowerTier = 'pro' | 'balanced' | 'vision';

export type GeminiErrorCode =
  | 'missing_key'
  | 'invalid_key'
  | 'rate_limited'
  | 'timeout'
  | 'provider_error';

export interface GeminiGenerateOptions {
  prompt: string;
  tier?: GeminiPowerTier;
  temperature?: number;
  maxOutputTokens?: number;
  responseMimeType?: 'application/json' | 'text/plain';
  inlineImage?: {
    mimeType: string;
    base64Data: string;
  };
  cacheTtlMs?: number;
  timeoutPerModelMs?: number;
  bypassCache?: boolean;
}

export interface GeminiGenerateResult {
  ok: boolean;
  text: string | null;
  modelUsed: string | null;
  fromCache: boolean;
  error?: string;
  errorCode?: GeminiErrorCode;
}

export function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || '').trim();
}

export function hasGeminiApiKey(): boolean {
  return getGeminiApiKey().length > 0;
}

function buildCascadeLadder(tier: GeminiPowerTier): string[] {
  const customModel = (process.env.GEMINI_MODEL || '').trim();
  const base: string[] =
    tier === 'vision'
      ? [
          'gemini-3.8-flash',
          'gemini-2.5-flash',
          'gemini-3.5-flash-lite',
          'gemini-2.5-pro',
        ]
      : tier === 'balanced'
        ? [
            'gemini-3.8-flash',
            'gemini-3.5-flash-lite',
            'gemini-3.1-flash-lite',
            'gemini-2.5-flash',
            'gemini-2.5-pro',
          ]
        : [
            // `pro`: fast reliable flash models first (avoid wasting 6s timeout on deep-thinking models for JSON tasks),
            // escalating to frontier reasoning (`gemini-4-carbon`) and `gemini-2.5-pro`.
            'gemini-3.8-flash',
            'gemini-2.5-flash',
            'gemini-4-carbon',
            'gemini-2.5-pro',
            'gemini-3.5-flash-lite',
          ];

  const ordered = customModel ? [customModel, ...base] : base;
  return Array.from(new Set(ordered));
}

interface CacheEntry {
  text: string;
  modelUsed: string;
  expiresAt: number;
}

const MAX_CACHE_ENTRIES = 250;
const MAX_CONCURRENT_REQUESTS = 3;
const MAX_REQUESTS_PER_WINDOW = 14;
const RATE_WINDOW_MS = 60_000;

// Module-level singletons (persisted across hot requests in Node runtime)
const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<GeminiGenerateResult>>();
const modelCooldownUntil = new Map<string, number>();
const recentRequestTimestamps: number[] = [];

let activeConcurrentCount = 0;
const waitQueue: Array<() => void> = [];

function computeRequestHash(opts: GeminiGenerateOptions): string {
  const imgTag = opts.inlineImage
    ? `|img:${opts.inlineImage.mimeType}:${opts.inlineImage.base64Data.length}:${opts.inlineImage.base64Data.slice(0, 64)}`
    : '';
  return `${opts.tier || 'pro'}|${opts.responseMimeType || 'text/plain'}|${opts.temperature ?? 0.25}|${opts.prompt}${imgTag}`;
}

function getCachedResult(hash: string): CacheEntry | null {
  const entry = responseCache.get(hash);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(hash);
    return null;
  }
  return entry;
}

function setCachedResult(hash: string, text: string, modelUsed: string, ttlMs: number): void {
  if (ttlMs <= 0) return;
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(hash, {
    text,
    modelUsed,
    expiresAt: Date.now() + ttlMs,
  });
}

function acquireConcurrencySlot(): Promise<void> {
  if (activeConcurrentCount < MAX_CONCURRENT_REQUESTS) {
    activeConcurrentCount++;
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    waitQueue.push(() => {
      activeConcurrentCount++;
      resolve();
    });
  });
}

function releaseConcurrencySlot(): void {
  activeConcurrentCount = Math.max(0, activeConcurrentCount - 1);
  const next = waitQueue.shift();
  if (next) next();
}

function pruneAndCheckRateWindow(): boolean {
  const now = Date.now();
  while (recentRequestTimestamps.length > 0 && now - recentRequestTimestamps[0] > RATE_WINDOW_MS) {
    recentRequestTimestamps.shift();
  }
  return recentRequestTimestamps.length < MAX_REQUESTS_PER_WINDOW;
}

function recordRequestTimestamp(): void {
  recentRequestTimestamps.push(Date.now());
}

function isModelOnCooldown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() > until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markModelCooldown(model: string, status: number): void {
  // 429 Too Many Requests / 503 Overloaded -> 45s cooldown for this specific model
  // 404 Not Found / 400 Unsupported -> 15 min cooldown so we skip directly to available models
  const durationMs = status === 404 || status === 400 ? 15 * 60_000 : 45_000;
  modelCooldownUntil.set(model, Date.now() + durationMs);
}

/**
 * Executes a Gemini generation request with automatic model cascade,
 * anti-saturation concurrency gating, deduplication, and caching.
 */
export async function generateWithGeminiCascade(
  options: GeminiGenerateOptions
): Promise<GeminiGenerateResult> {
  const geminiKey = getGeminiApiKey();
  if (!geminiKey) {
    return {
      ok: false,
      text: null,
      modelUsed: null,
      fromCache: false,
      error: 'GEMINI_API_KEY no configurada en el servidor.',
      errorCode: 'missing_key',
    };
  }

  const tier: GeminiPowerTier = options.tier ?? 'pro';
  const cacheTtlMs = options.cacheTtlMs ?? 10 * 60_000; // Default 10 minutes
  const timeoutMs = options.timeoutPerModelMs ?? 7_500;
  const hash = computeRequestHash(options);

  // 1. Check LRU Cache first (0 quota consumption)
  if (!options.bypassCache) {
    const cached = getCachedResult(hash);
    if (cached) {
      return {
        ok: true,
        text: cached.text,
        modelUsed: cached.modelUsed,
        fromCache: true,
      };
    }
  }

  // 2. Check In-Flight Deduplication
  const existingInFlight = inFlightRequests.get(hash);
  if (existingInFlight) {
    return existingInFlight;
  }

  const executionPromise = (async (): Promise<GeminiGenerateResult> => {
    await acquireConcurrencySlot();
    try {
      const models = buildCascadeLadder(tier);
      let lastError = 'No se pudo obtener respuesta de los modelos Gemini.';
      let lastErrorCode: GeminiErrorCode = 'provider_error';

      const healthyModels = models.filter((m) => !isModelOnCooldown(m));
      const inCooldownModels = models.filter((m) => isModelOnCooldown(m));
      const candidateModels =
        healthyModels.length > 0 ? healthyModels : [...inCooldownModels].reverse();

      for (const model of candidateModels) {
        if (!pruneAndCheckRateWindow()) {
          await new Promise((r) => setTimeout(r, 250));
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
          recordRequestTimestamp();

          const parts: Array<Record<string, unknown>> = [{ text: options.prompt }];
          if (options.inlineImage) {
            parts.push({
              inline_data: {
                mime_type: options.inlineImage.mimeType,
                data: options.inlineImage.base64Data,
              },
            });
          }

          const generationConfig: Record<string, unknown> = {
            temperature: options.temperature ?? 0.25,
          };
          if (options.maxOutputTokens) {
            generationConfig.maxOutputTokens = options.maxOutputTokens;
          }
          if (options.responseMimeType) {
            generationConfig.responseMimeType = options.responseMimeType;
          }

          const resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiKey,
              },
              body: JSON.stringify({
                contents: [{ role: 'user', parts }],
                generationConfig,
              }),
              signal: controller.signal,
            }
          );

          clearTimeout(timer);

          if (!resp.ok) {
            // Fast-fail on invalid/unauthorized key — retrying other models won't help.
            if (resp.status === 401 || resp.status === 403) {
              return {
                ok: false,
                text: null,
                modelUsed: null,
                fromCache: false,
                error: `Clave GEMINI_API_KEY inválida o sin permisos (HTTP ${resp.status}).`,
                errorCode: 'invalid_key',
              };
            }

            if (resp.status === 400) {
              // Check whether 400 is actually an invalid API key vs unsupported model/payload
              let errText = '';
              try {
                errText = (await resp.text()).slice(0, 400);
              } catch {
                // ignore body read error
              }
              if (/API_KEY_INVALID|API key not valid/i.test(errText)) {
                return {
                  ok: false,
                  text: null,
                  modelUsed: null,
                  fromCache: false,
                  error: 'GEMINI_API_KEY inválida. Verifica el valor configurado en Vercel/.env.local.',
                  errorCode: 'invalid_key',
                };
              }
              markModelCooldown(model, resp.status);
              lastError = `HTTP 400 en ${model}`;
              lastErrorCode = 'provider_error';
              continue;
            }

            if (resp.status === 429 || resp.status === 503 || resp.status === 404) {
              markModelCooldown(model, resp.status);
              lastErrorCode = resp.status === 429 ? 'rate_limited' : 'provider_error';
            }
            lastError = `HTTP ${resp.status} en ${model}`;
            continue;
          }

          const json = (await resp.json()) as {
            candidates?: {
              content?: {
                parts?: Array<{ text?: string; thought?: boolean }>;
              };
            }[];
          };
          const responseParts = json.candidates?.[0]?.content?.parts ?? [];
          const rawText = responseParts
            .filter((p) => !p.thought && typeof p.text === 'string')
            .map((p) => p.text)
            .join('\n')
            .trim();

          if (rawText.length > 0) {
            if (!options.bypassCache && cacheTtlMs > 0) {
              setCachedResult(hash, rawText, model, cacheTtlMs);
            }
            return {
              ok: true,
              text: rawText,
              modelUsed: model,
              fromCache: false,
            };
          }

          lastError = `Respuesta vacía de ${model}`;
          lastErrorCode = 'provider_error';
        } catch (err) {
          clearTimeout(timer);
          const isAbort = err instanceof Error && err.name === 'AbortError';
          if (isAbort) {
            modelCooldownUntil.set(model, Date.now() + 20_000);
            lastError = `Tiempo de espera agotado en ${model}`;
            lastErrorCode = 'timeout';
          } else {
            lastError = err instanceof Error ? err.message : `Error de red en ${model}`;
            lastErrorCode = 'provider_error';
          }
          continue;
        }
      }

      return {
        ok: false,
        text: null,
        modelUsed: null,
        fromCache: false,
        error: lastError,
        errorCode: lastErrorCode,
      };
    } finally {
      releaseConcurrencySlot();
      inFlightRequests.delete(hash);
    }
  })();

  inFlightRequests.set(hash, executionPromise);
  return executionPromise;
}

/**
 * Safely parses JSON from an AI response, stripping optional markdown code fences if present.
 * Supports both JSON objects (`{...}`) and arrays (`[...]`).
 */
export function parseCleanJsonFromAi<T = unknown>(rawText: string | null): T | null {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try extracting the outermost JSON object or array
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');

    const tryObject =
      firstBrace >= 0 && lastBrace > firstBrace && (firstBracket < 0 || firstBrace < firstBracket);
    if (tryObject) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // Fall through
      }
    }
    if (firstBracket >= 0 && lastBracket > firstBracket) {
      try {
        return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}
