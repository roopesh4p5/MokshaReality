import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import {
  ColumnMapping,
  ExistingProjectSnapshot,
  detectDuplicatesForBatch,
  parseRawRowToCandidate,
} from "@/lib/excel-project-parser";

const MAX_ROWS_PER_UPLOAD = 500;

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawRows = Array.isArray(body.rows) ? (body.rows as Record<string, string>[]) : [];
    const mapping = (body.mapping || {}) as ColumnMapping;

    if (rawRows.length === 0) {
      return NextResponse.json(
        { error: "No rows found in the uploaded sheet." },
        { status: 400 }
      );
    }

    if (rawRows.length > MAX_ROWS_PER_UPLOAD) {
      return NextResponse.json(
        { error: `Maximum ${MAX_ROWS_PER_UPLOAD} rows allowed per bulk upload.` },
        { status: 400 }
      );
    }

    if (!mapping.title) {
      return NextResponse.json(
        { error: "Please map a column to Project Name before previewing." },
        { status: 400 }
      );
    }

    const nonEmptyRows = rawRows.filter((row) =>
      Object.values(row || {}).some((val) => String(val ?? "").trim().length > 0)
    );

    if (nonEmptyRows.length === 0) {
      return NextResponse.json(
        { error: "All rows in the sheet appear to be empty." },
        { status: 400 }
      );
    }

    const [builders, cities, localities, existingProjects] = await Promise.all([
      prisma.builder.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { name: "asc" },
      }),
      prisma.city.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { displayOrder: "asc" },
      }),
      prisma.locality.findMany({
        select: { id: true, name: true, slug: true, cityId: true },
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        select: {
          id: true,
          title: true,
          slug: true,
          builderId: true,
          cityId: true,
          localityId: true,
          address: true,
          category: true,
          status: true,
          priceDisplay: true,
          priceMinLakhs: true,
          priceMaxLakhs: true,
          configurations: true,
          possessionDate: true,
          totalLandArea: true,
          unitsCount: true,
          reraNumber: true,
          publishStatus: true,
          description: true,
          updatedAt: true,
          builder: { select: { name: true } },
          locality: { select: { name: true } },
        },
      }),
    ]);

    if (cities.length === 0 || localities.length === 0) {
      return NextResponse.json(
        { error: "No cities or localities configured in the database yet." },
        { status: 400 }
      );
    }

    const snapshots: ExistingProjectSnapshot[] = existingProjects.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      builderId: p.builderId,
      builderName: p.builder.name,
      cityId: p.cityId,
      localityId: p.localityId,
      localityName: p.locality.name,
      address: p.address,
      category: p.category,
      status: p.status,
      priceDisplay: p.priceDisplay,
      priceMinLakhs: p.priceMinLakhs,
      priceMaxLakhs: p.priceMaxLakhs,
      configurations: p.configurations,
      possessionDate: p.possessionDate,
      totalLandArea: p.totalLandArea,
      unitsCount: p.unitsCount,
      reraNumber: p.reraNumber,
      publishStatus: p.publishStatus,
      description: p.description,
      updatedAt: p.updatedAt.toISOString(),
    }));

    const candidates = nonEmptyRows.map((row, idx) =>
      parseRawRowToCandidate(row, mapping, idx + 1, { builders, cities, localities })
    );

    const previewRows = detectDuplicatesForBatch(candidates, snapshots);

    const newBuildersSet = new Set<string>();
    let exactDbDuplicates = 0;
    let similarDbDuplicates = 0;
    let inSheetDuplicates = 0;
    let soldOutCount = 0;
    let newCount = 0;

    for (const r of previewRows) {
      if (r.candidate.isSoldOut) soldOutCount++;
      if (!r.candidate.builderMatchedExisting && r.candidate.builderName) {
        newBuildersSet.add(r.candidate.builderName);
      }
      if (!r.duplicate) {
        newCount++;
      } else if (r.duplicate.kind === "EXACT_DB") {
        exactDbDuplicates++;
      } else if (r.duplicate.kind === "SIMILAR_DB") {
        similarDbDuplicates++;
      } else {
        inSheetDuplicates++;
      }
    }

    return NextResponse.json({
      rows: previewRows,
      lookups: { builders, cities, localities },
      summary: {
        totalRows: previewRows.length,
        newCount,
        exactDbDuplicates,
        similarDbDuplicates,
        inSheetDuplicates,
        soldOutCount,
        newBuildersToCreate: Array.from(newBuildersSet),
      },
    });
  } catch (err) {
    console.error("Bulk upload preview error:", err);
    return NextResponse.json(
      { error: "Failed to analyze spreadsheet rows." },
      { status: 500 }
    );
  }
}
