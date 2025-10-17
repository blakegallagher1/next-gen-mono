import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleError } from "@/lib/http";

export async function GET() {
  try {
    const [leadCounts, recentCalls, topOwners] = await Promise.all([
      prisma.lead.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.callLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { lead: { include: { owner: true, property: true } } },
      }),
      prisma.lead.findMany({
        include: { owner: true },
        orderBy: { potentialValue: "desc" },
        take: 5,
      }),
    ]);

    return NextResponse.json({
      statusCounts: leadCounts.reduce(
        (acc, item) => ({ ...acc, [item.status]: item._count._all }),
        {} as Record<string, number>
      ),
      recentCalls,
      topOwners,
    });
  } catch (error) {
    return handleError(error);
  }
}
