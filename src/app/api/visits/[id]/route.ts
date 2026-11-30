import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, canAccessModule } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session || !canAccessModule(session.role, "visits")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json();

  const updated = await prisma.siteVisit.update({
    where: { id },
    data: {
      ...(body.status ? { status: body.status } : {}),
      ...(body.feedback !== undefined ? { feedback: body.feedback } : {}),
      ...(body.nextStep !== undefined ? { nextStep: body.nextStep } : {}),
      ...(body.scheduledAt ? { scheduledAt: new Date(body.scheduledAt) } : {}),
    },
  });

  return NextResponse.json({ visit: updated });
}
