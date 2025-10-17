import { z } from "zod";

export const ownerInputSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(10),
  email: z.string().email().optional().or(z.literal("")),
  organization: z.string().optional(),
  notes: z.string().optional(),
});

export const propertyInputSchema = z.object({
  ownerId: z.string().cuid(),
  name: z.string().min(1),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().min(2),
  postalCode: z.string().min(3),
  propertyType: z.string().min(1),
  squareFeet: z.number().int().positive().optional(),
  occupancyRate: z.number().min(0).max(100).optional(),
  annualIncome: z.number().nonnegative().optional(),
  targetPrice: z.number().positive().optional(),
  notes: z.string().optional(),
});

export const leadInputSchema = z.object({
  ownerId: z.string().cuid(),
  propertyId: z.string().cuid(),
  status: z.enum([
    "NEW",
    "QUALIFYING",
    "FOLLOW_UP",
    "NEGOTIATING",
    "CLOSED_WON",
    "CLOSED_LOST",
  ]),
  priority: z.number().min(1).max(5).default(3),
  potentialValue: z.number().nonnegative().optional(),
  lastContactedAt: z.coerce.date().optional(),
  nextFollowUpAt: z.coerce.date().optional(),
  stageNotes: z.string().optional(),
});

export const callLogInputSchema = z.object({
  leadId: z.string().cuid(),
  dialedNumber: z.string().min(8),
  agentType: z.string().optional(),
  agentProfile: z.string().optional(),
  outcome: z.string().optional(),
  summary: z.string().optional(),
  sentimentScore: z.number().min(-1).max(1).optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  followUpTask: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const callScriptSchema = z.object({
  title: z.string().min(1),
  persona: z.string().min(1),
  opening: z.string().min(1),
  qualificationQuestions: z.string().min(1),
  objectionHandling: z.string().min(1),
  closing: z.string().min(1),
});

export type OwnerInput = z.infer<typeof ownerInputSchema>;
export type PropertyInput = z.infer<typeof propertyInputSchema>;
export type LeadInput = z.infer<typeof leadInputSchema>;
export type CallLogInput = z.infer<typeof callLogInputSchema>;
export type CallScriptInput = z.infer<typeof callScriptSchema>;
