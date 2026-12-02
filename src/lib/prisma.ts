import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatasourceUrl(): string | undefined {
  // Prefer pooled database URLs in serverless environments to avoid exhausting
  // direct-connection limits (e.g., prisma_migration role limits).
  const candidates = [
    process.env.DATABASE_URL_POOLED,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL,
  ];
  const raw =
    candidates.find(
      (url) => url?.startsWith("postgres://") || url?.startsWith("postgresql://")
    ) ?? process.env.DATABASE_URL;

  if (!raw) return undefined;

  if (
    process.env.NODE_ENV === "production" &&
    (raw.startsWith("postgres://") || raw.startsWith("postgresql://"))
  ) {
    try {
      const parsed = new URL(raw);
      if (!parsed.searchParams.has("connection_limit")) {
        parsed.searchParams.set("connection_limit", "1");
      }
      return parsed.toString();
    } catch {
      return raw;
    }
  }

  return raw;
}

const datasourceUrl = resolveDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

globalForPrisma.prisma = prisma;
