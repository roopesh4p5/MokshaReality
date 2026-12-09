export type DbTarget = "local" | "supabase";

export interface ResolvedDatabaseUrls {
  target: DbTarget;
  runtimeUrl: string | undefined;
  directUrl: string | undefined;
  sourceVar: string | null;
  directSourceVar: string | null;
}

export function isPostgresUrl(url: unknown): url is string;
export function isLocalDatabaseUrl(url: unknown): boolean;
export function maskDatabaseUrl(url: string | undefined): string;
export function loadEnvFiles(options?: {
  cwd?: string;
  mode?: string;
  baseEnv?: NodeJS.ProcessEnv;
}): Record<string, string | undefined>;
export function hasRemoteDatabaseEnv(env?: NodeJS.ProcessEnv | Record<string, string | undefined>): boolean;
export function resolveDbTarget(
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>,
  explicitTarget?: string
): DbTarget;
export function resolveDatabaseUrls(
  env?: NodeJS.ProcessEnv | Record<string, string | undefined>,
  options?: {
    target?: string;
    forProductionRuntime?: boolean;
  }
): ResolvedDatabaseUrls;
