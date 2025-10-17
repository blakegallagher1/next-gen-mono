import type { CallLog, CallScript, Lead, Owner, Property } from "@prisma/client";

type LeadWithRelations = Lead & {
  owner: Owner;
  property: Property;
  calls: CallLog[];
};

type OwnerWithRelations = Owner & {
  properties: Property[];
  leads: Lead[];
};

type PropertyWithOwner = Property & {
  owner: Owner;
};

export type { LeadWithRelations, OwnerWithRelations, PropertyWithOwner, CallScript };

export interface InsightPayload {
  statusCounts: Record<string, number>;
}
