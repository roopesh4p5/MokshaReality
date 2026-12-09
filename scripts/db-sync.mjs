import { execFileSync, execSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import {
  isLocalDatabaseUrl,
  loadEnvFiles,
  maskDatabaseUrl,
  resolveDatabaseUrls,
} from "../src/lib/db-adapter.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

function runCommand(command, args, env, label) {
  console.log(`[db-sync] ${label}...`);
  execFileSync(command, args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env,
  });
}

function checkTcpPort(host, port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.on("connect", () => finish(true));
    socket.on("timeout", () => finish(false));
    socket.on("error", () => finish(false));
  });
}

function tryStartLocalPostgres() {
  try {
    const services = execSync("brew services list", {
      cwd: ROOT_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const pgLine = services
      .split(/\r?\n/)
      .find((line) => /^postgresql(@\d+)?\s+/.test(line.trim()));
    if (!pgLine) return false;
    const serviceName = pgLine.trim().split(/\s+/)[0];
    console.log(`[db-sync] Starting local PostgreSQL service (${serviceName})...`);
    execFileSync("brew", ["services", "start", serviceName], {
      cwd: ROOT_DIR,
      stdio: "inherit",
    });
    return true;
  } catch {
    return false;
  }
}

async function ensureLocalPostgresReady(localUrl) {
  let parsed;
  try {
    parsed = new URL(localUrl);
  } catch {
    return;
  }

  const host = parsed.hostname || "localhost";
  const port = Number(parsed.port || 5432);
  const dbName = parsed.pathname.replace(/^\//, "") || "moksha_realty";
  const username = decodeURIComponent(parsed.username || process.env.USER || "postgres");

  if (!isLocalDatabaseUrl(localUrl)) return;

  let reachable = await checkTcpPort(host, port);
  if (!reachable) {
    const started = tryStartLocalPostgres();
    if (started) {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await new Promise((r) => setTimeout(r, 500));
        reachable = await checkTcpPort(host, port);
        if (reachable) break;
      }
    }
  }

  if (!reachable) {
    throw new Error(
      `Local PostgreSQL is not reachable at ${host}:${port}.\n` +
        `Start PostgreSQL (e.g. "brew services start postgresql@18") and re-run.`
    );
  }

  // Ensure the target database exists if psql/createdb CLI is available.
  try {
    const checkSql = `SELECT 1 FROM pg_database WHERE datname = '${dbName.replace(/'/g, "''")}'`;
    const existsOut = execFileSync(
      "psql",
      ["-h", host, "-p", String(port), "-U", username, "-d", "postgres", "-tAc", checkSql],
      { cwd: ROOT_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }
    ).trim();

    if (existsOut !== "1") {
      console.log(`[db-sync] Creating local database "${dbName}"...`);
      execFileSync(
        "createdb",
        ["-h", host, "-p", String(port), "-U", username, dbName],
        { cwd: ROOT_DIR, stdio: "inherit" }
      );
    }
  } catch (err) {
    // If psql isn't installed or auth needs password, let prisma db push report the real DB error.
    if (err?.code !== "ENOENT") {
      const msg = String(err?.stderr || err?.message || "");
      if (msg && !msg.includes("Operation not permitted")) {
        console.warn(`[db-sync] Could not pre-check database "${dbName}": ${msg.trim()}`);
      }
    }
  }
}

/**
 * Queries every model and scalar column in Prisma.dmmf to guarantee the live database
 * schema matches `prisma/schema.prisma` with zero missing tables or columns.
 */
export async function verifySchemaSync(datasourceUrl) {
  const { PrismaClient, Prisma } = await import("@prisma/client");
  const prisma = new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);

  try {
    await prisma.$queryRaw`SELECT 1`;
    const models = Prisma.dmmf.datamodel.models;

    for (const model of models) {
      const delegateName = model.name[0].toLowerCase() + model.name.slice(1);
      const delegate = prisma[delegateName];
      if (!delegate || typeof delegate.findMany !== "function") {
        throw new Error(`Missing Prisma Client delegate for model "${model.name}".`);
      }

      const select = {};
      for (const field of model.fields) {
        if (field.kind === "scalar") {
          select[field.name] = true;
        }
      }

      await delegate.findMany({ take: 0, select });
    }

    return { modelCount: models.length };
  } finally {
    await prisma.$disconnect();
  }
}

async function ensureSeededAndAdmin(directUrl, cliEnv) {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient(directUrl ? { datasourceUrl: directUrl } : undefined);

  try {
    const cityCount = await prisma.city.count();
    if (cityCount === 0) {
      console.log("[db-sync] Empty database detected; running initial seed...");
      runCommand("npx", ["tsx", "prisma/seed.ts"], cliEnv, "Seeding database");
      return;
    }

    const adminEmail = "roopesh4p5@gmail.com";
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      console.log(`[db-sync] Seeding super admin user ${adminEmail}...`);
      const passwordHash = await bcrypt.hash("Test@123", 10);
      await prisma.user.create({
        data: {
          name: "Roopesh",
          email: adminEmail,
          passwordHash,
          role: "SUPER_ADMIN",
          active: true,
        },
      });
    } else if (existingAdmin.role === "ADMIN") {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { role: "SUPER_ADMIN" },
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}

export async function syncDatabase(options = {}) {
  const mode =
    options.mode ||
    (options.target === "supabase" ? "production" : "development");
  const env = loadEnvFiles({ cwd: ROOT_DIR, mode, baseEnv: process.env });
  const resolved = resolveDatabaseUrls(env, {
    target: options.target,
    forProductionRuntime: false,
  });

  const directUrl = resolved.directUrl || resolved.runtimeUrl;
  const cliEnv = {
    ...env,
    DB_TARGET: resolved.target,
    ...(directUrl ? { DATABASE_URL: directUrl } : {}),
  };

  console.log(
    `[db-sync] target=${resolved.target} source=${resolved.directSourceVar ?? "none"} url=${maskDatabaseUrl(directUrl)}`
  );

  if (options.statusOnly) {
    runCommand("npx", ["prisma", "validate"], cliEnv, "Validating Prisma schema");
    if (!directUrl) {
      console.warn(`[db-sync] No database URL resolved for target="${resolved.target}".`);
      return { synced: false, resolved, cliEnv };
    }
    const { modelCount } = await verifySchemaSync(directUrl);
    console.log(`[db-sync] Schema verified: ${modelCount} models in sync.`);
    return { synced: true, resolved, cliEnv };
  }

  if (!directUrl) {
    const message = `No PostgreSQL connection URL found for target="${resolved.target}".`;
    if (resolved.target === "supabase" && (env.VERCEL === "1" || options.requireRemote)) {
      throw new Error(
        `${message} Set POSTGRES_URL, DATABASE_URL, or DIRECT_URL in Vercel/Supabase environment variables.`
      );
    }
    console.warn(`[db-sync] ${message} Skipping push/seed.`);
    runCommand("npx", ["prisma", "validate"], cliEnv, "Validating Prisma schema");
    runCommand("npx", ["prisma", "generate"], cliEnv, "Generating Prisma Client");
    return { synced: false, reason: "missing-url", resolved, cliEnv };
  }

  if (resolved.target === "local") {
    await ensureLocalPostgresReady(directUrl);
  }

  runCommand("npx", ["prisma", "validate"], cliEnv, "Validating Prisma schema");
  runCommand("npx", ["prisma", "generate"], cliEnv, "Generating Prisma Client");

  const pushArgs = ["prisma", "db", "push", "--skip-generate"];
  if (options.acceptDataLoss !== false) {
    pushArgs.push("--accept-data-loss");
  }
  runCommand("npx", pushArgs, cliEnv, `Pushing Prisma schema to ${resolved.target}`);

  const { modelCount } = await verifySchemaSync(directUrl);
  console.log(`[db-sync] Verified ${modelCount} Prisma models against ${resolved.target} DB.`);

  if (!options.skipSeed) {
    await ensureSeededAndAdmin(directUrl, cliEnv);
  }

  return { synced: true, resolved, cliEnv };
}

function parseCliArgs(argv) {
  const opts = {
    target: undefined,
    statusOnly: false,
    skipSeed: false,
    acceptDataLoss: true,
    requireRemote: false,
  };

  for (const arg of argv) {
    if (arg.startsWith("--target=")) {
      opts.target = arg.slice("--target=".length);
    } else if (arg === "--local") {
      opts.target = "local";
    } else if (arg === "--supabase") {
      opts.target = "supabase";
    } else if (arg === "--status") {
      opts.statusOnly = true;
    } else if (arg === "--skip-seed") {
      opts.skipSeed = true;
    } else if (arg === "--strict-data-loss") {
      opts.acceptDataLoss = false;
    } else if (arg === "--require-remote") {
      opts.requireRemote = true;
    }
  }
  return opts;
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  const opts = parseCliArgs(process.argv.slice(2));
  syncDatabase(opts).catch((err) => {
    console.error("[db-sync] Failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
