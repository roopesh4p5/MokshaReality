import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFiles, resolveDatabaseUrls } from "../src/lib/db-adapter.mjs";
import { syncDatabase } from "./db-sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function main() {
  const env = loadEnvFiles({ cwd: ROOT_DIR, mode: "production", baseEnv: process.env });
  const resolved = resolveDatabaseUrls(env, {
    target: "supabase",
    forProductionRuntime: true,
  });

  await syncDatabase({
    target: "supabase",
    mode: "production",
    requireRemote: env.VERCEL === "1" || Boolean(env.VERCEL_ENV),
  });

  const buildEnv = {
    ...process.env,
    DB_TARGET: "supabase",
    ...(resolved.runtimeUrl ? { DATABASE_URL: resolved.runtimeUrl } : {}),
  };

  console.log("[vercel-build] Running Next.js production build...");
  execSync("npm run build", { cwd: ROOT_DIR, stdio: "inherit", env: buildEnv });
}

main().catch((err) => {
  console.error("[vercel-build] Failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
