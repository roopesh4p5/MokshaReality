import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnvFiles, resolveDatabaseUrls } from "../src/lib/db-adapter.mjs";
import { syncDatabase } from "./db-sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function main() {
  const rawArgs = process.argv.slice(2);
  const skipSync =
    process.env.SKIP_DB_SYNC === "1" || rawArgs.includes("--skip-db-sync");
  const nextArgs = [];
  for (const arg of rawArgs) {
    if (arg === "--skip-db-sync" || arg === "--") continue;
    if (arg === "--host") {
      nextArgs.push("--hostname");
    } else if (arg.startsWith("--host=")) {
      nextArgs.push(`--hostname=${arg.slice("--host=".length)}`);
    } else {
      nextArgs.push(arg);
    }
  }

  const env = loadEnvFiles({ cwd: ROOT_DIR, mode: "development", baseEnv: process.env });
  const resolved = resolveDatabaseUrls(env, {
    target: "local",
    forProductionRuntime: false,
  });

  if (!skipSync) {
    await syncDatabase({ target: "local", mode: "development" });
  }

  const devEnv = {
    ...process.env,
    NODE_ENV: "development",
    DB_TARGET: "local",
    ...(resolved.runtimeUrl ? { DATABASE_URL: resolved.runtimeUrl } : {}),
  };

  const nextBin = path.join(ROOT_DIR, "node_modules", ".bin", "next");
  const child = spawn(nextBin, ["dev", "--webpack", ...nextArgs], {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env: devEnv,
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      if (!child.killed) {
        child.kill(signal);
      }
    });
  }

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[dev] Failed to start dev server:", err instanceof Error ? err.message : err);
  process.exit(1);
});
