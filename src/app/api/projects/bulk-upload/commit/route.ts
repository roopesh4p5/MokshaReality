import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";
import { ParsedProjectCandidate, slugify } from "@/lib/excel-project-parser";

interface CommitItem {
  action: "CREATE" | "UPDATE" | "SKIP";
  targetProjectId?: string;
  publishStatus?: "PUBLISHED" | "DRAFT" | "ARCHIVED";
  candidate: ParsedProjectCandidate;
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const items = Array.isArray(body.items) ? (body.items as CommitItem[]) : [];
    const fileName = String(body.fileName || "spreadsheet-upload");

    if (items.length === 0) {
      return NextResponse.json({ error: "No items provided to import." }, { status: 400 });
    }

    const [existingBuilders, existingProjects] = await Promise.all([
      prisma.builder.findMany({ select: { id: true, name: true, slug: true } }),
      prisma.project.findMany({ select: { id: true, slug: true, images: true, reraNumber: true, reraStatus: true } }),
    ]);

    const builderById = new Map(existingBuilders.map((b) => [b.id, b]));
    const builderByLowerName = new Map(existingBuilders.map((b) => [b.name.toLowerCase(), b]));
    const usedBuilderSlugs = new Set(existingBuilders.map((b) => b.slug));

    const projectById = new Map(existingProjects.map((p) => [p.id, p]));
    const usedProjectSlugs = new Set(existingProjects.map((p) => p.slug));

    const createdBuilders: { id: string; name: string }[] = [];
    const created: { id: string; title: string; slug: string; publishStatus: string }[] = [];
    const updated: { id: string; title: string; slug: string; publishStatus: string }[] = [];
    const errors: { rowIndex: number; title: string; error: string }[] = [];
    let skippedCount = 0;

    async function resolveOrCreateBuilderId(candidate: ParsedProjectCandidate): Promise<string> {
      if (candidate.builderId && builderById.has(candidate.builderId)) {
        return candidate.builderId;
      }

      const cleanName = (candidate.builderName || "Moksha Curated Developer").trim();
      const existingByName = builderByLowerName.get(cleanName.toLowerCase());
      if (existingByName) {
        return existingByName.id;
      }

      let bSlug = slugify(cleanName) || `developer-${Date.now()}`;
      let suffix = 2;
      while (usedBuilderSlugs.has(bSlug)) {
        bSlug = `${slugify(cleanName)}-${suffix++}`;
      }
      usedBuilderSlugs.add(bSlug);

      const newBuilder = await prisma.builder.create({
        data: {
          name: cleanName,
          slug: bSlug,
          tagline: `Curated Developments by ${cleanName}`,
          description: `${cleanName} residential and commercial developments in Bengaluru curated by Moksha Realty.`,
          establishedYear: 2010,
          completedProjectsCount: 10,
          headquarters: "Bengaluru",
          seoTitle: `${cleanName} Projects in Bengaluru | Moksha Realty`,
          seoDescription: `Explore residences and upcoming launches by ${cleanName} in Bengaluru with Moksha Realty.`,
          isFeatured: false,
        },
      });

      const entry = { id: newBuilder.id, name: newBuilder.name, slug: newBuilder.slug };
      builderById.set(entry.id, entry);
      builderByLowerName.set(entry.name.toLowerCase(), entry);
      createdBuilders.push({ id: entry.id, name: entry.name });
      return entry.id;
    }

    function allocateUniqueProjectSlug(base: string): string {
      const cleanBase = slugify(base) || `project-${Date.now()}`;
      let candidateSlug = cleanBase;
      let counter = 2;
      while (usedProjectSlugs.has(candidateSlug)) {
        candidateSlug = `${cleanBase}-${counter++}`;
      }
      usedProjectSlugs.add(candidateSlug);
      return candidateSlug;
    }

    for (const item of items) {
      if (item.action === "SKIP") {
        skippedCount++;
        continue;
      }

      const cand = item.candidate;
      if (!cand || !cand.title?.trim()) {
        errors.push({
          rowIndex: cand?.rowIndex || 0,
          title: cand?.title || "Untitled",
          error: "Missing project title",
        });
        continue;
      }

      try {
        const builderId = await resolveOrCreateBuilderId(cand);
        const publishStatus = item.publishStatus || (cand.isSoldOut ? "DRAFT" : "PUBLISHED");

        if (item.action === "UPDATE" && item.targetProjectId) {
          const existing = projectById.get(item.targetProjectId);
          if (!existing) {
            errors.push({
              rowIndex: cand.rowIndex,
              title: cand.title,
              error: "Target project to update no longer exists",
            });
            continue;
          }

          const updatedProject = await prisma.project.update({
            where: { id: existing.id },
            data: {
              title: cand.title.trim(),
              builderId,
              cityId: cand.cityId,
              localityId: cand.localityId,
              address: cand.address || undefined,
              category: cand.category,
              status: cand.status,
              priceMinLakhs: cand.priceMinLakhs,
              priceMaxLakhs: cand.priceMaxLakhs,
              priceDisplay: cand.priceDisplay,
              priceQualifier: cand.priceQualifier,
              configurations: cand.configurations,
              bhkTags: cand.bhkTags,
              areaMinSqft: cand.areaMinSqft,
              areaMaxSqft: cand.areaMaxSqft,
              ...(cand.totalLandArea ? { totalLandArea: cand.totalLandArea } : {}),
              ...(cand.towersCount !== null ? { towersCount: cand.towersCount } : {}),
              ...(cand.unitsCount !== null ? { unitsCount: cand.unitsCount } : {}),
              ...(cand.possessionDate ? { possessionDate: cand.possessionDate } : {}),
              ...(cand.reraNumber
                ? { reraNumber: cand.reraNumber, reraStatus: cand.reraStatus, reraLastChecked: new Date() }
                : {}),
              description: cand.description,
              highlights: JSON.stringify(cand.highlights || []),
              amenities: JSON.stringify(cand.amenities || []),
              ...(cand.floorPlans.length > 0
                ? {
                    floorPlans: JSON.stringify(
                      cand.floorPlans.map((fp) => ({
                        ...fp,
                        image: fp.image || cand.images?.[0] || "",
                      }))
                    ),
                  }
                : {}),
              ...(Array.isArray(cand.images) && cand.images.length > 0
                ? { images: JSON.stringify(cand.images) }
                : {}),
              publishStatus,
            },
          });

          updated.push({
            id: updatedProject.id,
            title: updatedProject.title,
            slug: updatedProject.slug,
            publishStatus: updatedProject.publishStatus,
          });
          continue;
        }

        // CREATE
        const slug = allocateUniqueProjectSlug(cand.slugBase || cand.title);
        const createdProject = await prisma.project.create({
          data: {
            title: cand.title.trim(),
            slug,
            builderId,
            cityId: cand.cityId,
            localityId: cand.localityId,
            address: cand.address || `${cand.localityName}, ${cand.cityName}`,
            latitude: Number(cand.latitude) || 12.9716,
            longitude: Number(cand.longitude) || 77.5946,
            description: cand.description || `${cand.title} in ${cand.localityName}.`,
            highlights: JSON.stringify(cand.highlights || []),
            category: cand.category || "APARTMENT",
            transactionType: "BUY",
            status: cand.status || "NEW_LAUNCH",
            priceMinLakhs: cand.priceMinLakhs,
            priceMaxLakhs: cand.priceMaxLakhs,
            priceDisplay: cand.priceDisplay || "Price on Request (Indicative)",
            priceQualifier: cand.priceQualifier || "INDICATIVE",
            configurations: cand.configurations || "2 & 3 BHK",
            bhkTags: cand.bhkTags || "2,3",
            areaMinSqft: cand.areaMinSqft,
            areaMaxSqft: cand.areaMaxSqft,
            totalLandArea: cand.totalLandArea,
            towersCount: cand.towersCount,
            unitsCount: cand.unitsCount,
            furnishing: "UNFURNISHED",
            possessionDate: cand.possessionDate,
            reraNumber: cand.reraNumber,
            reraStatus: cand.reraStatus || "PENDING_VERIFICATION",
            reraSource: `Bulk Excel Import (${fileName})`,
            reraLastChecked: new Date(),
            amenities: JSON.stringify(cand.amenities || []),
            images: JSON.stringify(Array.isArray(cand.images) ? cand.images : []),
            floorPlans: JSON.stringify(
              (cand.floorPlans || []).map((fp) => ({
                ...fp,
                image: fp.image || cand.images?.[0] || "",
              }))
            ),
            brochureUrl: `/api/brochure/${slug}`,
            nearbyLandmarks: JSON.stringify([]),
            isFeatured: false,
            isLuxury: false,
            isInvestmentPick: false,
            homepageOrder: 50,
            publishStatus,
            seoTitle: `${cand.title} in ${cand.localityName}, ${cand.cityName} | Moksha Realty`,
            seoDescription: cand.description.slice(0, 155),
          },
        });

        created.push({
          id: createdProject.id,
          title: createdProject.title,
          slug: createdProject.slug,
          publishStatus: createdProject.publishStatus,
        });
      } catch (rowErr) {
        console.error(`Bulk import row #${cand.rowIndex} failed:`, rowErr);
        errors.push({
          rowIndex: cand.rowIndex,
          title: cand.title,
          error: rowErr instanceof Error ? rowErr.message : "Database error",
        });
      }
    }

    return NextResponse.json({
      created,
      updated,
      skippedCount,
      createdBuilders,
      errors,
    });
  } catch (err) {
    console.error("Bulk upload commit error:", err);
    return NextResponse.json(
      { error: "Unable to complete bulk import." },
      { status: 500 }
    );
  }
}
