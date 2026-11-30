import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "projects")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const sub = await prisma.ownerSubmission.findUnique({ where: { id } });
  if (!sub) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let convertedPropertyId = sub.convertedPropertyId;

  if (body.status === "APPROVED" && !convertedPropertyId) {
    const cityRecord =
      (await prisma.city.findFirst({
        where: { name: { contains: sub.city.slice(0, 4) } },
      })) || (await prisma.city.findFirst());

    const locRecord =
      (await prisma.locality.findFirst({
        where: { name: { contains: sub.locality.slice(0, 4) } },
      })) || (await prisma.locality.findFirst({ where: { cityId: cityRecord?.id } }));

    if (cityRecord && locRecord) {
      const slug = `owner-${sub.propertyType.toLowerCase()}-${sub.locality
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;

      const createdProp = await prisma.property.create({
        data: {
          title: `${sub.bhk ? `${sub.bhk} ` : ""}${sub.propertyType.replace("_", " ")} in ${sub.locality}`,
          slug,
          cityId: cityRecord.id,
          localityId: locRecord.id,
          address: sub.address || `${sub.locality}, ${sub.city}`,
          transactionType: sub.transactionType,
          propertyType: sub.propertyType,
          bhk: sub.bhk,
          areaSqft: sub.areaSqft,
          priceLakhs: sub.priceLakhs,
          priceDisplay: sub.expectedPriceDisplay,
          priceQualifier: "CONFIRMED",
          furnishing: "SEMI_FURNISHED",
          description: sub.description || `Verified owner listing in ${sub.locality}, ${sub.city}.`,
          images: sub.photos,
          reraStatus: "NOT_APPLICABLE",
          publishStatus: "PUBLISHED",
          ownerName: sub.ownerName,
          ownerPhone: sub.ownerPhone,
          ownerEmail: sub.ownerEmail,
        },
      });
      convertedPropertyId = createdProp.id;
    }
  }

  const updated = await prisma.ownerSubmission.update({
    where: { id },
    data: {
      status: body.status,
      adminNotes: body.adminNotes ?? sub.adminNotes,
      convertedPropertyId,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.userId,
      userName: session.name,
      action: `OWNER_SUBMISSION_${body.status}`,
      entityType: "OWNER_SUBMISSION",
      entityId: id,
      summary: `Owner submission by ${sub.ownerName} marked ${body.status}`,
    },
  });

  return NextResponse.json({ submission: updated });
}
