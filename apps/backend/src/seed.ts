import { prisma } from './db.js';
import { hashPassword } from './auth.js';

async function main() {
  await prisma.product.upsert({
    where: { sku: 'filmora-ai-300' },
    update: {},
    create: {
      sku: 'filmora-ai-300',
      name: '300 Filmora AI Credits',
      description: 'Filmora AI credits for desktop and web, valid for 1 month.',
      type: 'credits',
      credits: 300,
      priceCents: 990,
      validityDays: 30
    }
  });

  await prisma.product.upsert({
    where: { sku: 'filmora-ai-1000' },
    update: {},
    create: {
      sku: 'filmora-ai-1000',
      name: '1000 Filmora AI Credits',
      description: 'Best value AI credits pack, valid for 1 month.',
      type: 'credits',
      credits: 1000,
      priceCents: 2990,
      validityDays: 30
    }
  });

  await prisma.product.upsert({
    where: { sku: 'cloud-10gb' },
    update: {},
    create: {
      sku: 'cloud-10gb',
      name: '10 GB Cloud Storage',
      description: 'Extra cloud storage, valid for 1 month.',
      type: 'cloud',
      cloudGb: 10,
      priceCents: 590,
      validityDays: 30
    }
  });

  const rewards = [
    ['600 Filmora AI Credits', 2500, 600, 0, 'mobile'],
    ['300 Filmora AI Credits', 1800, 300, 0, 'mobile'],
    ['150 Filmora AI Credits', 1200, 150, 0, 'mobile'],
    ['50 Filmora AI Credits', 500, 50, 0, 'mobile'],
    ['30 Filmora AI Credits', 300, 30, 0, 'mobile'],
    ['1000 Filmora AI Credits', 1500, 1000, 0, 'desktop'],
    ['500 Filmora AI Credits', 750, 500, 0, 'desktop'],
    ['300 Filmora AI Credits', 450, 300, 0, 'desktop'],
    ['10 GB of FREE Cloud Storage', 500, 0, 10, 'cloud']
  ] as const;

  for (const [title, pointsCost, credits, cloudGb, scope] of rewards) {
    const existed = await prisma.reward.findFirst({ where: { title, pointsCost, scope } });
    if (!existed) {
      await prisma.reward.create({
        data: {
          title,
          description: `${title} valid for 1 month`,
          pointsCost,
          credits,
          cloudGb,
          scope,
          validityDays: 30
        }
      });
    }
  }

  const passwordHash = await hashPassword('demo123456');
  await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'nicholas zhang',
      passwordHash,
      points: 1800,
      credits: 120,
      cloudGb: 2
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log('Seed completed');
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
