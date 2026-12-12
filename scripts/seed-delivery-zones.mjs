import { PrismaClient } from "@prisma/client";

const zones = [
  ["Nyarugenge", "Kigali", 5000, 1],
  ["Kicukiro", "Kigali", 6000, 2],
  ["Gasabo", "Kigali", 7000, 3],
  ["Kamonyi", "South", 12000, 10],
  ["Bugesera", "East", 14000, 11],
  ["Rwamagana", "East", 15000, 12],
  ["Rulindo", "North", 15000, 13],
  ["Muhanga", "South", 16000, 14],
  ["Kayonza", "East", 18000, 20],
  ["Gicumbi", "North", 18000, 21],
  ["Gakenke", "North", 18000, 22],
  ["Nyanza", "South", 18000, 23],
  ["Ruhango", "South", 18000, 24],
  ["Gisagara", "South", 20000, 25],
  ["Huye", "South", 20000, 26],
  ["Ngoma", "East", 20000, 27],
  ["Gatsibo", "East", 22000, 28],
  ["Nyagatare", "East", 24000, 29],
  ["Kirehe", "East", 24000, 30],
  ["Musanze", "North", 22000, 31],
  ["Burera", "North", 24000, 32],
  ["Nyamagabe", "South", 22000, 33],
  ["Nyaruguru", "South", 24000, 34],
  ["Karongi", "West", 22000, 35],
  ["Ngororero", "West", 22000, 36],
  ["Nyabihu", "West", 24000, 37],
  ["Rubavu", "West", 26000, 38],
  ["Rutsiro", "West", 24000, 39],
  ["Nyamasheke", "West", 28000, 40],
  ["Rusizi", "West", 30000, 41],
];

const prisma = new PrismaClient();

for (const [district, province, fee, sortOrder] of zones) {
  await prisma.deliveryZone.upsert({
    where: { district },
    update: { province, sortOrder, active: true },
    create: { district, province, fee, sortOrder, active: true },
  });
}

console.log("delivery zones:", await prisma.deliveryZone.count());
await prisma.$disconnect();
