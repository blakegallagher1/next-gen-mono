import { PrismaClient, LeadStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const owners = await prisma.owner.createMany({
    data: [
      {
        firstName: "Linda",
        lastName: "Garcia",
        phone: "+14155550100",
        email: "linda@garciaholdings.com",
        organization: "Garcia Holdings",
        notes: "Owns multiple retail strips across Bay Area",
      },
      {
        firstName: "Marcus",
        lastName: "Lee",
        phone: "+17185550121",
        email: "marcus.lee@lighthousecap.com",
        organization: "Lighthouse Capital",
        notes: "Interested in divesting underperforming office assets",
      },
    ],
    skipDuplicates: true,
  });

  console.log(`Seeded ${owners.count} owners`);

  const ownerList = await prisma.owner.findMany();

  const [linda] = ownerList;
  const marcus = ownerList[1];

  if (!linda || !marcus) {
    throw new Error("Expected seed owners to exist");
  }

  const properties = await prisma.property.createMany({
    data: [
      {
        ownerId: linda.id,
        name: "Mission Retail Plaza",
        addressLine1: "2450 Mission St",
        city: "San Francisco",
        state: "CA",
        postalCode: "94110",
        propertyType: "Retail",
        squareFeet: 12000,
        occupancyRate: 95,
        annualIncome: 480000,
        targetPrice: 5500000,
        notes: "Anchor tenant lease up in 6 months",
      },
      {
        ownerId: marcus.id,
        name: "Harborview Offices",
        addressLine1: "1180 Harbor Blvd",
        city: "Costa Mesa",
        state: "CA",
        postalCode: "92626",
        propertyType: "Office",
        squareFeet: 82000,
        occupancyRate: 68,
        annualIncome: 2100000,
        targetPrice: 15500000,
        notes: "High vacancy on top floors, strong location",
      },
    ],
    skipDuplicates: true,
  });

  console.log(`Seeded ${properties.count} properties`);

  const propertyList = await prisma.property.findMany();

  const missionRetail = propertyList.find((p) => p.name === "Mission Retail Plaza");
  const harborview = propertyList.find((p) => p.name === "Harborview Offices");

  if (!missionRetail || !harborview) {
    throw new Error("Expected seed properties to exist");
  }

  await prisma.lead.createMany({
    data: [
      {
        ownerId: linda.id,
        propertyId: missionRetail.id,
        status: LeadStatus.QUALIFYING,
        priority: 2,
        potentialValue: 5200000,
        stageNotes: "Linda open to offers contingent on quick close",
      },
      {
        ownerId: marcus.id,
        propertyId: harborview.id,
        status: LeadStatus.FOLLOW_UP,
        priority: 1,
        potentialValue: 15000000,
        stageNotes: "Marcus wants to see LOI by end of month",
      },
    ],
    skipDuplicates: true,
  });

  await prisma.callScript.createMany({
    data: [
      {
        title: "Commercial Acquisition Intro",
        persona: "Commercial acquisition specialist",
        opening:
          "Hi {owner_first_name}, this is {agent_name} reaching out on behalf of Skyline Ventures. We specialize in acquiring high-quality commercial assets in {property_city}.",
        qualificationQuestions:
          "Are you currently considering any changes to the portfolio that includes {property_name}?\nWhat would a successful transaction look like for you?\nDo you have timing expectations if you did explore a sale?",
        objectionHandling:
          "I completely understand your hesitation. We typically structure offers that minimize disruption to tenants and can move as quickly or as thoughtfully as you prefer.",
        closing:
          "Would you be open to a short follow-up call this week where we can share a preliminary valuation range and explore fit?",
      },
    ],
    skipDuplicates: true,
  });

  console.log("Seed data complete");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
