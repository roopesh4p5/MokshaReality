import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatasourceUrl(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.DATABASE_URL_POOLED,
    process.env.POSTGRES_URL,
  ];
  return (
    candidates.find(
      (url) => url?.startsWith("postgres://") || url?.startsWith("postgresql://")
    ) ?? process.env.DATABASE_URL
  );
}

const datasourceUrl = resolveDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
