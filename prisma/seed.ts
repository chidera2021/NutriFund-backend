/**
 * Prisma seed script
 * Run: npm run db:seed
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await prisma.donation.deleteMany();
  await prisma.campaign.deleteMany();

  // Create campaigns
  const campaigns = await Promise.all([
    prisma.campaign.create({
      data: {
        title: "Feed 100 Children in Kaduna",
        description:
          "Help us provide daily nutritious meals to 100 underprivileged children in Kaduna State. Your donation directly funds breakfast and lunch programs at 3 community schools.",
        organizationName: "NourishNigeria Foundation",
        targetAmount: 50000,
        raisedAmount: 32400,
        currency: "XLM",
        category: "child_nutrition",
        location: "Kaduna, Nigeria",
        stellarAddress: "GAHJJJKMOKYE4RVPZEWZTKH5FVI4PA3VL7GK2LFNUBSGBV3QLKQXNHB",
        isActive: true,
        donorCount: 148,
        startDate: new Date("2025-01-01"),
        endDate: new Date("2025-12-31"),
      },
    }),
    prisma.campaign.create({
      data: {
        title: "School Meals for 500 Students",
        description:
          "Provide daily school meals to 500 primary school students in rural Ogun State.",
        organizationName: "EduFeed Africa",
        targetAmount: 80000,
        raisedAmount: 61200,
        currency: "XLM",
        category: "school_meals",
        location: "Ogun State, Nigeria",
        stellarAddress: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
        isActive: true,
        donorCount: 312,
        startDate: new Date("2025-02-01"),
        endDate: new Date("2025-11-30"),
      },
    }),
    prisma.campaign.create({
      data: {
        title: "Emergency Food Relief – Borno",
        description:
          "Urgent food relief for 1,000 displaced families in Borno State affected by flooding.",
        organizationName: "Relief Bridge NGO",
        targetAmount: 120000,
        raisedAmount: 98500,
        currency: "XLM",
        category: "emergency_relief",
        location: "Borno State, Nigeria",
        stellarAddress: "GDQOE23CFSUMSVQK4Y5JHPPYK73VYCNHZHA7ENKCV37P6SUEO6XQBKPP",
        isActive: true,
        donorCount: 521,
        startDate: new Date("2025-03-15"),
      },
    }),
  ]);

  console.log(`✅ Created ${campaigns.length} campaigns`);

  // Create sample donations
  const donations = await Promise.all([
    prisma.donation.create({
      data: {
        campaignId: campaigns[0].id,
        donorAddress: "GABC1234567890ABCDEF1234567890ABCDEF1234567890ABCDEF1234567890",
        amount: 500,
        currency: "XLM",
        txHash: "abc123def456abc123def456abc123def456abc123def456abc123def456abc1",
        message: "Keep up the great work!",
        isAnonymous: false,
        verified: true,
      },
    }),
    prisma.donation.create({
      data: {
        campaignId: campaigns[1].id,
        donorAddress: "GDEF1234567890ABCDEF1234567890ABCDEF1234567890ABCDEF1234567890",
        amount: 1000,
        currency: "XLM",
        txHash: "def456abc123def456abc123def456abc123def456abc123def456abc123def4",
        isAnonymous: true,
        verified: true,
      },
    }),
    prisma.donation.create({
      data: {
        campaignId: campaigns[2].id,
        donorAddress: "GHIJ1234567890ABCDEF1234567890ABCDEF1234567890ABCDEF1234567890",
        amount: 2500,
        currency: "XLM",
        txHash: "789xyz123abc789xyz123abc789xyz123abc789xyz123abc789xyz123abc789x",
        message: "Praying for the families",
        isAnonymous: false,
        verified: true,
      },
    }),
  ]);

  console.log(`✅ Created ${donations.length} donations`);
  console.log("🎉 Seed complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
