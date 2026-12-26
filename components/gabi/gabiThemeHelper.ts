export const GABI_THEME_STORAGE_KEY = 'kairos_theme_override';

export interface GabiUserCandidate {
  username?: string | null;
  email?: string | null;
  displayName?: string | null;
  name?: string | null;
  profile?: {
    username?: string | null;
    email?: string | null;
    displayName?: string | null;
    name?: string | null;
  } | null;
}

const GABI_TOKEN_PATTERNS = [
  /^gabi+\d*$/,
  /^gaby+\d*$/,
  /^gabriell?a\d*$/,
  // Match glued usernames/handles like "Gabiicelestevillamil", "gabiceleste", "gabrielavillamil"
  // while still rejecting unrelated words like "gabinetes" or "gabilan".
  /^gabi{2,}[a-z0-9]*$/,
  /^gaby{2,}[a-z0-9]*$/,
  /^gabriell?a[a-z0-9]*$/,
  /^gabi+(?:celeste|villamil)[a-z0-9]*$/,
  /^gaby+(?:celeste|villamil)[a-z0-9]*$/,
];

function normalizeText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesGabiToken(raw?: string | null): boolean {
  if (!raw) return false;
  const normalized = normalizeText(raw);
  if (!normalized) return false;

  // If email-like, inspect only the local-part before '@'
  const base = normalized.includes('@') ? normalized.split('@')[0] : normalized;

  // Split on whitespace and common separators (dots, underscores, dashes)
  const tokens = base.split(/[^a-z0-9]+/).filter(Boolean);
  for (const token of tokens) {
    if (GABI_TOKEN_PATTERNS.some((pattern) => pattern.test(token))) {
      return true;
    }
  }

  return false;
}

/**
 * Detects whether the active account belongs to Gabi / Gaby / Gabriela
 * without false positives (e.g. "gabinetes" returns false).
 */
export function isGabiUser(user?: GabiUserCandidate | null): boolean {
  if (!user) return false;

  const candidates = [
    user.username,
    user.displayName,
    user.name,
    user.email,
    user.profile?.username,
    user.profile?.displayName,
    user.profile?.name,
    user.profile?.email,
  ];

  return candidates.some(matchesGabiToken);
}

/**
 * Resolves Gabi theme activation safely across SSR & CSR:
 * 1. URL `?previewTheme=gabi` -> true | `?previewTheme=default` -> false
 * 2. localStorage override (`kairos_theme_override`) -> `'gabi'` / `'default'`
 * 3. Account identity via `isGabiUser(user)`
 */
export function shouldActivateGabiTheme(user?: GabiUserCandidate | null): boolean {
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const preview = params.get('previewTheme');
      if (preview === 'gabi') return true;
      if (preview === 'default') return false;
    } catch {
      // Ignore malformed location search
    }

    try {
      const stored = window.localStorage.getItem(GABI_THEME_STORAGE_KEY);
      if (stored === 'gabi') return true;
      if (stored === 'default') return false;
    } catch {
      // Ignore storage access errors (private mode / blocked storage)
    }
  }

  return isGabiUser(user);
}
