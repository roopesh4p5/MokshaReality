import fs from "node:fs";
import path from "node:path";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

const REMOTE_RUNTIME_CANDIDATES = [
  "SUPABASE_DATABASE_URL",
  "DATABASE_URL_POOLED",
  "POSTGRES_URL",
  "DATABASE_URL",
  "DIRECT_URL",
  "POSTGRES_URL_NON_POOLING",
  "SUPABASE_DIRECT_URL",
];

const REMOTE_DIRECT_CANDIDATES = [
  "SUPABASE_DIRECT_URL",
  "DIRECT_URL",
  "POSTGRES_URL_NON_POOLING",
  "POSTGRES_URL",
  "DATABASE_URL",
  "SUPABASE_DATABASE_URL",
  "DATABASE_URL_POOLED",
];

/**
 * Returns true if the given string is a PostgreSQL connection URI.
 */
export function isPostgresUrl(url) {
  return (
    typeof url === "string" &&
    (url.startsWith("postgres://") || url.startsWith("postgresql://"))
  );
}

/**
 * Returns true if a PostgreSQL URI points to a local database instance.
 */
export function isLocalDatabaseUrl(url) {
  if (!isPostgresUrl(url)) return false;
  try {
    const parsed = new URL(url);
    const host = (parsed.hostname || "").toLowerCase();
    if (!host) return true;
    return LOCAL_HOSTS.has(host);
  } catch {
    return /@(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)(:|\/|$)/i.test(url);
  }
}

/**
 * Masks credentials in a PostgreSQL connection URI for safe logging.
 */
export function maskDatabaseUrl(url) {
  if (!url) return "(not set)";
  try {
    const parsed = new URL(url);
    if (parsed.password) {
      parsed.password = "***";
    }
    return parsed.toString();
  } catch {
    return url.replace(/:([^:@/]+)@/, ":***@");
  }
}

/**
 * Parses a `.env` file into key-value pairs without mutating `process.env`.
 */
function parseDotEnv(content) {
  const result = {};
  const lines = content.split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const line = trimmed.startsWith("export ") ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      const quote = value[0];
      value = value.slice(1, -1);
      if (quote === '"') {
        value = value
          .replace(/\\n/g, "\n")
          .replace(/\\r/g, "\r")
          .replace(/\\t/g, "\t");
      }
    } else {
      const commentIdx = value.indexOf(" #");
      if (commentIdx !== -1) {
        value = value.slice(0, commentIdx).trim();
      }
    }

    result[key] = value;
  }

  return result;
}

/**
 * Loads `.env*` files in Next.js precedence order without overwriting variables
 * already defined in `baseEnv` (such as shell overrides or Vercel CI env vars).
 *
 * @param {{ cwd?: string; mode?: string; baseEnv?: Record<string, string | undefined> }} [options]
 * @returns {Record<string, string | undefined>}
 */
export function loadEnvFiles({
  cwd = process.cwd(),
  mode = process.env.NODE_ENV || "development",
  baseEnv = process.env,
} = {}) {
  /** @type {Record<string, string | undefined>} */
  const merged = {};
  const candidates = [
    ".env",
    `.env.${mode}`,
    ".env.local",
    `.env.${mode}.local`,
  ];

  for (const filename of candidates) {
    const filePath = path.join(cwd, filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      const parsed = parseDotEnv(fs.readFileSync(filePath, "utf8"));
      Object.assign(merged, parsed);
    } catch {
      // Ignore unreadable env file and continue with remaining sources.
    }
  }

  for (const [key, value] of Object.entries(baseEnv)) {
    if (value !== undefined) {
      merged[key] = value;
    }
  }

  return merged;
}

/**
 * Returns true if any non-local (e.g. Supabase) Postgres connection variable is configured.
 * @param {Record<string, string | undefined>} [env]
 * @returns {boolean}
 */
export function hasRemoteDatabaseEnv(env = process.env) {
  return REMOTE_RUNTIME_CANDIDATES.some((key) => {
    const val = env[key];
    return isPostgresUrl(val) && !isLocalDatabaseUrl(val);
  });
}

/**
 * Determines whether the current execution should target the local database or Supabase.
 *
 * - In local `dev` (`NODE_ENV=development` outside Vercel/CI), always resolves to `local`
 *   unless `DB_TARGET=supabase` is explicitly passed.
 * - On Vercel / CI or in production builds with remote Postgres env vars, resolves to `supabase`
 *   unless `DB_TARGET=local` is explicitly passed.
 *
 * @param {Record<string, string | undefined>} [env]
 * @param {string} [explicitTarget]
 * @returns {"local" | "supabase"}
 */
export function resolveDbTarget(env = process.env, explicitTarget) {
  const rawTarget = (explicitTarget || env.DB_TARGET || "").trim().toLowerCase();
  if (rawTarget === "local") return "local";
  if (rawTarget === "supabase" || rawTarget === "prod" || rawTarget === "production") {
    return "supabase";
  }

  if (env.VERCEL === "1" || Boolean(env.VERCEL_ENV) || env.CI === "true") {
    return "supabase";
  }

  if (env.NODE_ENV === "production") {
    return hasRemoteDatabaseEnv(env) ? "supabase" : "local";
  }

  return "local";
}

function findFirstMatchingUrl(env, keys, predicate) {
  for (const key of keys) {
    const val = env[key];
    if (isPostgresUrl(val) && predicate(val)) {
      return { url: val, sourceVar: key };
    }
  }
  return null;
}

function applyServerlessRuntimeParams(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "1");
    }
    if (parsed.port === "6543" && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Resolves the appropriate runtime and direct DDL PostgreSQL URLs for the selected target.
 *
 * @param {Record<string, string | undefined>} [env]
 * @param {{ target?: string; forProductionRuntime?: boolean }} [options]
 * @returns {{
 *   target: "local" | "supabase";
 *   runtimeUrl: string | undefined;
 *   directUrl: string | undefined;
 *   sourceVar: string | null;
 *   directSourceVar: string | null;
 * }}
 */
export function resolveDatabaseUrls(env = process.env, options = {}) {
  const target = resolveDbTarget(env, options.target);

  if (target === "local") {
    let match = null;
    if (isPostgresUrl(env.LOCAL_DATABASE_URL)) {
      match = { url: env.LOCAL_DATABASE_URL, sourceVar: "LOCAL_DATABASE_URL" };
    } else if (isPostgresUrl(env.DATABASE_URL) && isLocalDatabaseUrl(env.DATABASE_URL)) {
      match = { url: env.DATABASE_URL, sourceVar: "DATABASE_URL" };
    } else {
      const user = env.USER || env.LOGNAME || "postgres";
      match = {
        url: `postgresql://${user}@localhost:5432/moksha_realty?schema=public`,
        sourceVar: "default-local",
      };
    }

    return {
      target: "local",
      runtimeUrl: match.url,
      directUrl: match.url,
      sourceVar: match.sourceVar,
      directSourceVar: match.sourceVar,
    };
  }

  // Target: supabase (remote PostgreSQL)
  const runtimeMatch =
    findFirstMatchingUrl(env, REMOTE_RUNTIME_CANDIDATES, (u) => !isLocalDatabaseUrl(u)) ??
    findFirstMatchingUrl(env, REMOTE_RUNTIME_CANDIDATES, () => true);

  const directMatch =
    findFirstMatchingUrl(env, REMOTE_DIRECT_CANDIDATES, (u) => !isLocalDatabaseUrl(u)) ??
    findFirstMatchingUrl(env, REMOTE_DIRECT_CANDIDATES, () => true);

  const isProductionRuntime =
    options.forProductionRuntime ??
    (env.NODE_ENV === "production" || env.VERCEL === "1" || Boolean(env.VERCEL_ENV));

  const runtimeUrl =
    runtimeMatch && isProductionRuntime
      ? applyServerlessRuntimeParams(runtimeMatch.url)
      : runtimeMatch?.url;

  return {
    target: "supabase",
    runtimeUrl,
    directUrl: directMatch?.url,
    sourceVar: runtimeMatch?.sourceVar ?? null,
    directSourceVar: directMatch?.sourceVar ?? null,
  };
}
