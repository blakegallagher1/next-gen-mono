import { prisma } from "@/lib/prisma";
import Dashboard from "@/components/dashboard";
import { SWRConfig } from "swr";
import { fetcher } from "@/lib/fetcher";

export default async function HomePage() {
  const [leads, owners, properties, scripts, insights] = await Promise.all([
    prisma.lead.findMany({
      include: {
        owner: true,
        property: true,
        calls: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.owner.findMany({ include: { properties: true, leads: true } }),
    prisma.property.findMany({ include: { owner: true } }),
    prisma.callScript.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.lead.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const insightPayload = {
    statusCounts: insights.reduce(
      (acc, item) => ({ ...acc, [item.status]: item._count._all }),
      {} as Record<string, number>
    ),
  };

  return (
    <SWRConfig
      value={{
        fetcher,
        fallback: {
          "/api/leads": { leads },
          "/api/owners": { owners },
          "/api/properties": { properties },
          "/api/call-scripts": { scripts },
          "/api/insights": insightPayload,
        },
      }}
    >
      <Dashboard />
    </SWRConfig>
  );
}
