import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BRAND, safeJsonParse, RERA_STATUS_LABELS, PROJECT_STATUS_META } from "@/lib/constants";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const project = await prisma.project.findUnique({
    where: { slug },
    include: { builder: true, city: true, locality: true },
  });

  if (!project) {
    return NextResponse.json({ error: "Project brochure not found" }, { status: 404 });
  }

  const highlights = safeJsonParse<string[]>(project.highlights, []);
  const amenities = safeJsonParse<string[]>(project.amenities, []);
  const floorPlans = safeJsonParse<
    { title: string; config: string; areaSqft: string; priceNote: string }[]
  >(project.floorPlans, []);
  const landmarks = safeJsonParse<
    { name: string; category: string; distance: string }[]
  >(project.nearbyLandmarks, []);
  const reraInfo = RERA_STATUS_LABELS[project.reraStatus] || RERA_STATUS_LABELS.PENDING_VERIFICATION;
  const statusInfo = PROJECT_STATUS_META[project.status] || { label: project.status };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${project.title} — Fact Sheet &amp; Brochure | ${BRAND.name}</title>
  <style>
    body { font-family: Georgia, serif; color: #1A1A1F; max-width: 820px; margin: 40px auto; padding: 0 24px; line-height: 1.6; background: #FAF8F5; }
    .header { background: #141418; color: #FAF8F5; padding: 32px; border-radius: 12px; border-bottom: 3px solid #C8A46B; }
    .brand { font-size: 13px; letter-spacing: 3px; color: #C8A46B; text-transform: uppercase; font-family: sans-serif; }
    h1 { margin: 8px 0 4px; font-size: 32px; font-weight: 500; }
    .sub { color: #D4CFC7; font-family: sans-serif; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin: 24px 0; font-family: sans-serif; }
    .card { background: #FFFFFF; border: 1px solid #E6DFD3; border-radius: 10px; padding: 16px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #6B655D; }
    .val { font-size: 16px; font-weight: 600; margin-top: 4px; color: #141418; }
    h2 { font-size: 20px; border-bottom: 1px solid #E6DFD3; padding-bottom: 6px; margin-top: 28px; }
    ul { font-family: sans-serif; font-size: 14px; }
    .disclaimer { margin-top: 32px; padding: 16px; background: #F3EDE3; border-left: 3px solid #C8A46B; font-family: sans-serif; font-size: 12px; color: #4A453E; }
    @media print { .no-print { display: none; } body { background: #fff; margin: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="text-align:right;margin-bottom:12px;">
    <button onclick="window.print()" style="background:#141418;color:#FAF8F5;border:none;padding:10px 18px;border-radius:6px;cursor:pointer;font-family:sans-serif;">Print / Save as PDF</button>
  </div>
  <div class="header">
    <div class="brand">${BRAND.name} · ${BRAND.tagline}</div>
    <h1>${project.title}</h1>
    <div class="sub">${project.builder.name} · ${project.locality.name}, ${project.city.name} · ${statusInfo.label}</div>
  </div>

  <div class="grid">
    <div class="card"><div class="label">Price Range (${project.priceQualifier})</div><div class="val">${project.priceDisplay}</div></div>
    <div class="card"><div class="label">Configurations &amp; Area</div><div class="val">${project.configurations} (${project.areaMinSqft || "—"}–${project.areaMaxSqft || "—"} sq.ft)</div></div>
    <div class="card"><div class="label">Expected Possession</div><div class="val">${project.possessionDate || "To be confirmed"}</div></div>
    <div class="card"><div class="label">Project RERA Status</div><div class="val">${reraInfo.label}${project.reraNumber ? ` (${project.reraNumber})` : ""}</div></div>
  </div>

  <h2>Project Overview</h2>
  <p style="font-family:sans-serif;font-size:14px;">${project.description}</p>

  <h2>Key Highlights</h2>
  <ul>${highlights.map((h) => `<li>${h}</li>`).join("")}</ul>

  <h2>Configurations &amp; Indicative Floor Plans</h2>
  <ul>${floorPlans.map((fp) => `<li><strong>${fp.title}</strong> — ${fp.areaSqft} · ${fp.priceNote}</li>`).join("")}</ul>

  <h2>Lifestyle Amenities</h2>
  <p style="font-family:sans-serif;font-size:14px;">${amenities.join(" · ")}</p>

  <h2>Nearby Connectivity &amp; Landmarks</h2>
  <ul>${landmarks.map((l) => `<li><strong>${l.name}</strong> (${l.category}) — ${l.distance}</li>`).join("")}</ul>

  <div class="disclaimer">
    <strong>Advisory &amp; RERA Compliance Notice:</strong><br/>
    Prepared by <strong>${BRAND.advisorName}</strong> (${BRAND.advisorTitle}, ${BRAND.name}) · Phone: ${BRAND.phoneDisplay} · Email: ${BRAND.email}<br/>
    Agent RERA Registration: <strong>${BRAND.agentRera}</strong> (Note: This is the advisor's Karnataka RERA registration and is distinct from individual Project RERA registrations).<br/>
    Pricing labelled "Indicative" or projects with "RERA Pending" status are shared for informational discovery only and do not constitute an offer for sale until official RERA allotment and confirmed price sheets are issued.
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="${project.slug}-brochure.html"`,
    },
  });
}
