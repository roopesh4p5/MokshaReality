import { Prisma, PrismaClient } from "@prisma/client";
import { maskDatabaseUrl, resolveDatabaseUrls } from "./db-adapter.mjs";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaSignature: string | undefined;
  prismaTargetLogged: boolean | undefined;
};

const resolved = resolveDatabaseUrls(process.env);
const datasourceUrl = resolved.runtimeUrl;
const dmmfSignature = Prisma.dmmf.datamodel.models
  .map((m) => `${m.name}:${m.fields.map((f) => f.name).join(",")}`)
  .join("|");
const currentSignature = `${datasourceUrl ?? ""}|${dmmfSignature}`;

if (!globalForPrisma.prismaTargetLogged) {
  globalForPrisma.prismaTargetLogged = true;
  if (process.env.NODE_ENV === "development") {
    console.info(
      `[db-adapter] target=${resolved.target} source=${resolved.sourceVar ?? "none"} url=${maskDatabaseUrl(datasourceUrl)}`
    );
  }
}

const shouldRecreate =
  !globalForPrisma.prisma || globalForPrisma.prismaSignature !== currentSignature;

export const prisma = shouldRecreate
  ? new PrismaClient({
      ...(datasourceUrl ? { datasourceUrl } : {}),
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    })
  : globalForPrisma.prisma!;

globalForPrisma.prisma = prisma;
globalForPrisma.prismaSignature = currentSignature;
export const activeDbTarget = resolved.target;
