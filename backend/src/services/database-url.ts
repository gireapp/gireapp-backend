const NEON_HOST_SUFFIX = '.neon.tech';
const NEON_POOLER_MARKER = '-pooler';

/**
 * Prisma's 5s default is shorter than a suspended Neon compute takes to wake,
 * so the first query after idle failed with P1001.
 */
const NEON_WAKE_TIMEOUT_SECONDS = '20';

const NEON_DEFAULT_PARAMS: Record<string, string> = {
  connect_timeout: NEON_WAKE_TIMEOUT_SECONDS,
  pool_timeout: NEON_WAKE_TIMEOUT_SECONDS,
};

/** Prisma needs this behind a transaction-mode pooler such as Neon's PgBouncer. */
const NEON_POOLER_PARAMS: Record<string, string> = { pgbouncer: 'true' };

function parseDatabaseUrl(raw: string): URL {
  try {
    return new URL(raw);
  } catch {
    throw new Error('DATABASE_URL is not a valid URL. Check the value set in the environment.');
  }
}

function setMissing(url: URL, params: Record<string, string>): void {
  for (const [key, value] of Object.entries(params)) {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  }
}

/**
 * Adds Neon connection defaults to a database URL, never overriding a value
 * the URL already sets. Any other host is returned exactly as given.
 */
export function withNeonConnectionTimeouts(raw: string): string {
  const url = parseDatabaseUrl(raw);
  if (!url.hostname.endsWith(NEON_HOST_SUFFIX)) return raw;

  setMissing(url, NEON_DEFAULT_PARAMS);
  if (url.hostname.includes(NEON_POOLER_MARKER)) setMissing(url, NEON_POOLER_PARAMS);

  return url.toString();
}
