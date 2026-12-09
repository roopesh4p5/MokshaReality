import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadEnvFiles,
  maskDatabaseUrl,
  resolveDatabaseUrls,
} from "../src/lib/db-adapter.mjs";
import { syncDatabase } from "./db-sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function run(command, args, env = process.env) {
  execFileSync(command, args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env,
  });
}

async function main() {
  console.log("[pre-push] Checking Prisma schema, committed changes, and TypeScript...");

  // 1. Guard against uncommitted schema or seed changes that would be missed in production.
  try {
    const dirtyPrisma = execFileSync(
      "git",
      ["status", "--porcelain", "--", "prisma/schema.prisma", "prisma/seed.ts"],
      { cwd: ROOT_DIR, encoding: "utf8" }
    ).trim();

    if (dirtyPrisma) {
      throw new Error(
        "Uncommitted changes detected in prisma/:\n" +
          `${dirtyPrisma}\n` +
          "Commit your prisma/schema.prisma and prisma/seed.ts changes before pushing so Supabase & Vercel pick them up."
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Uncommitted changes")) {
      throw err;
    }
  }

  // 2. Validate Prisma schema and regenerate client so TypeScript checks against current schema.
  const localEnv = loadEnvFiles({ cwd: ROOT_DIR, mode: "development", baseEnv: process.env });
  const localResolved = resolveDatabaseUrls(localEnv, { target: "local" });
  const validateEnv = {
    ...localEnv,
    ...(localResolved.directUrl ? { DATABASE_URL: localResolved.directUrl } : {}),
  };

  run("npx", ["prisma", "validate"], validateEnv);
  run("npx", ["prisma", "generate"], validateEnv);

  // 3. Typecheck entire app against the generated Prisma client.
  run("npx", ["tsc", "--noEmit"], process.env);

  // 4. Report Supabase readiness (and optionally sync if explicitly requested).
  const prodEnv = loadEnvFiles({ cwd: ROOT_DIR, mode: "production", baseEnv: process.env });
  const supabaseResolved = resolveDatabaseUrls(prodEnv, {
    target: "supabase",
    forProductionRuntime: false,
  });

  if (process.env.SYNC_SUPABASE_ON_PUSH === "1") {
    await syncDatabase({ target: "supabase", mode: "production", requireRemote: true });
  } else if (supabaseResolved.directUrl) {
    console.log(
      `[pre-push] Supabase target detected (${maskDatabaseUrl(supabaseResolved.directUrl)}).`
    );
  } else {
    console.log(
      "[pre-push] Vercel will automatically sync & verify Supabase on deploy via scripts/vercel-build.mjs."
    );
  }

  console.log("[pre-push] All checks passed.");
}

main().catch((err) => {
  console.error("[pre-push] Blocked:", err instanceof Error ? err.message : err);
  process.exit(1);
});
