import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "@/lib/realtime";

const lead: any = {
  id: "lead_123",
  ownerId: "owner_1",
  propertyId: "property_1",
  status: "QUALIFYING",
  priority: 2,
  potentialValue: 5200000,
  stageNotes: "Open to quick close",
  owner: {
    firstName: "Linda",
    lastName: "Garcia",
    organization: "Garcia Holdings",
  },
  property: {
    name: "Mission Retail Plaza",
    city: "San Francisco",
    state: "CA",
    propertyType: "Retail",
    targetPrice: 5500000,
  },
};

const script: any = {
  persona: "Commercial acquisition specialist",
  opening: "Hello there",
  qualificationQuestions: "What is your timing?",
  objectionHandling: "We can structure flexible terms.",
  closing: "Let's connect soon",
};

describe("buildSystemPrompt", () => {
  it("injects lead and script metadata", () => {
    const prompt = buildSystemPrompt({ lead, script });
    expect(prompt).toContain("Mission Retail Plaza");
    expect(prompt).toContain("Linda Garcia");
    expect(prompt).toContain("Commercial acquisition specialist");
    expect(prompt).toContain("Open to quick close");
  });
});
