

import { PrismaClient } from "../generated/prisma/index.js";

const prisma = new PrismaClient();

const defaultUser = {
  email: "vishwas@yopmail.com",
  password: "Test@123",
};

async function seedUserAndWallet() {
  const user = await prisma.user.upsert({
    where: {
      email: defaultUser.email,
    },
    update: {
      password: defaultUser.password,
    },
    create: {
      email: defaultUser.email,
      password: defaultUser.password,
    },
  });

  await prisma.wallet.upsert({
    where: {
      userId: user.id,
    },
    update: {
      balance: 1000,
    },
    create: {
      userId: user.id,
      balance: 1000,
      currency: "USD",
    },
  });

  console.log("✅ User and Wallet seeded");
}

async function seedInventory() {
  const count = await prisma.inventory.count();

  if (count > 0) {
    console.log("✅ Inventory already exists");
    return;
  }

  const inventoryItems = Array.from({ length: 100 }).map((_, index) => ({
    title: `Product ${index + 1}`,
    stockCount: Math.floor(Math.random() * 50) + 1,
    price: Number((Math.random() * 500 + 10).toFixed(2)),
  }));

  await prisma.inventory.createMany({
    data: inventoryItems,
  });

  console.log(`✅ Seeded ${inventoryItems.length} inventory items`);
}

async function main() {
  await seedUserAndWallet();
  await seedInventory();

  console.log("🎉 Database seeding completed");
}

main()
  .catch((error) => {
    console.error("❌ Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });