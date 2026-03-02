import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // Clear existing data
  await prisma.purchase.deleteMany({});
  await prisma.reservation.deleteMany({});
  await prisma.drop.deleteMany({});
  await prisma.user.deleteMany({});

  // Create sample users
  const user1 = await prisma.user.create({
    data: {
      username: 'sneaker_fan',
      email: 'fan@example.com',
    },
  });

  const user2 = await prisma.user.create({
    data: {
      username: 'collector_pro',
      email: 'collector@example.com',
    },
  });

  const user3 = await prisma.user.create({
    data: {
      username: 'hype_beast',
      email: 'hypebeast@example.com',
    },
  });

  console.log('Created users:', { user1, user2, user3 });

  // Create sample drops
  const drop1 = await prisma.drop.create({
    data: {
      name: 'Air Jordan 1 Retro High OG - Black/Red',
      price: 170,
      totalStock: 100,
      availableStock: 100,
      reservedStock: 0,
      soldStock: 0,
    },
  });

  const drop2 = await prisma.drop.create({
    data: {
      name: 'Nike SB Dunk Low - Panda',
      price: 120,
      totalStock: 50,
      availableStock: 50,
      reservedStock: 0,
      soldStock: 0,
    },
  });

  const drop3 = await prisma.drop.create({
    data: {
      name: 'Yeezy 350 V2 - Zebra',
      price: 220,
      totalStock: 75,
      availableStock: 75,
      reservedStock: 0,
      soldStock: 0,
    },
  });

  console.log('Created drops:', { drop1, drop2, drop3 });

  // Create sample purchases for activity feed
  const purchase1 = await prisma.purchase.create({
    data: {
      userId: user1.id,
      dropId: drop1.id,
    },
  });

  const purchase2 = await prisma.purchase.create({
    data: {
      userId: user2.id,
      dropId: drop1.id,
    },
  });

  const purchase3 = await prisma.purchase.create({
    data: {
      userId: user3.id,
      dropId: drop1.id,
    },
  });

  const purchase4 = await prisma.purchase.create({
    data: {
      userId: user1.id,
      dropId: drop2.id,
    },
  });

  console.log('Created purchases:', {
    purchase1,
    purchase2,
    purchase3,
    purchase4,
  });

  // Update stock after purchases
  await prisma.drop.update({
    where: { id: drop1.id },
    data: {
      availableStock: 97,
      soldStock: 3,
    },
  });

  await prisma.drop.update({
    where: { id: drop2.id },
    data: {
      availableStock: 49,
      soldStock: 1,
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
