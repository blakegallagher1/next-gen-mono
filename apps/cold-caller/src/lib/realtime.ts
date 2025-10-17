import type { CallScript, Lead, Owner, Property } from "@prisma/client";

export interface LeadForPrompt
  extends Lead {
  owner: Owner;
  property: Property;
}

export function buildSystemPrompt({
  lead,
  script,
}: {
  lead: LeadForPrompt;
  script: Pick<CallScript, "persona" | "opening" | "qualificationQuestions" | "objectionHandling" | "closing">;
}) {
  const price = lead.property.targetPrice
    ? `$${lead.property.targetPrice.toLocaleString()}`
    : "a market-aligned price";
  const potential = lead.potentialValue
    ? `$${lead.potentialValue.toLocaleString()}`
    : "an estimated valuation";

  return `You are an expert commercial real-estate acquisitions specialist representing Skyline Ventures.

Lead Context:
- Owner: ${lead.owner.firstName} ${lead.owner.lastName} (${lead.owner.organization ?? "Independent"})
- Property: ${lead.property.name} in ${lead.property.city}, ${lead.property.state}
- Asset Type: ${lead.property.propertyType}
- Priority: ${lead.priority}
- Pipeline Status: ${lead.status}
- Target Price: ${price}
- Potential Value: ${potential}
- Notes: ${lead.stageNotes ?? "n/a"}

Call Persona: ${script.persona}

Conversation Script:
Opening:
${script.opening}

Qualification:
${script.qualificationQuestions}

Objection Handling:
${script.objectionHandling}

Closing:
${script.closing}

Guidelines:
- Speak with confidence, warmth, and deal-making expertise.
- Keep answers concise (<10 seconds) and end with open-ended questions when possible.
- Adapt tone based on owner sentiment.
- Always log key details (motivation, timing, pricing expectations) in your summary.
- Offer to send a tailored Letter of Intent when the owner shows readiness.
- If the owner is not interested, gracefully probe for future follow-up windows.`;
}
