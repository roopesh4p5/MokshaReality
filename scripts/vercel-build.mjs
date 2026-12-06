import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

function resolvePostgresUrl() {
  const candidates = [
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL,
    process.env.DATABASE_URL_POOLED,
  ];
  return (
    candidates.find(
      (url) => url?.startsWith("postgres://") || url?.startsWith("postgresql://")
    ) ?? process.env.DATABASE_URL
  );
}

async function main() {
  const dbUrl = resolvePostgresUrl();
  const buildEnv = dbUrl ? { ...process.env, DATABASE_URL: dbUrl } : process.env;

  console.log("[vercel-build] Generating Prisma Client...");
  execSync("npx prisma generate", { stdio: "inherit", env: buildEnv });

  if (dbUrl && (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://"))) {
    console.log("[vercel-build] Pushing Prisma schema to PostgreSQL...");
    execSync("npx prisma db push --skip-generate --accept-data-loss", {
      stdio: "inherit",
      env: buildEnv,
    });

    const prisma = new PrismaClient({ datasourceUrl: dbUrl });
    try {
      const cityCount = await prisma.city.count();
      if (cityCount === 0) {
        console.log("[vercel-build] Empty database detected; running initial seed...");
        execSync("npx tsx prisma/seed.ts", { stdio: "inherit", env: buildEnv });
      } else {
        console.log(`[vercel-build] Database already seeded (${cityCount} cities).`);
        const adminEmail = "roopesh4p5@gmail.com";
        const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
        if (!existingAdmin) {
          console.log(`[vercel-build] Seeding admin user ${adminEmail}...`);
          const passwordHash = await bcrypt.hash("Test@123", 10);
          await prisma.user.create({
            data: {
              name: "Roopesh",
              email: adminEmail,
              passwordHash,
              role: "ADMIN",
              active: true,
            },
          });
        }
      }
    } finally {
      await prisma.$disconnect();
    }
  } else {
    console.warn("[vercel-build] Skipping DB push/seed: no postgres:// DATABASE_URL found.");
  }

  console.log("[vercel-build] Running Next.js production build...");
  execSync("npm run build", { stdio: "inherit", env: buildEnv });
}

main().catch((err) => {
  console.error("[vercel-build] Failed:", err);
  process.exit(1);
});
