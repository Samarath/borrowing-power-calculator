import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

const LENDERS = [
  {
    code: 'A',
    name: 'Lender A',
    interestRate: 6.09,
    assessmentBuffer: 3.0,
    rentalIncomeShare: 80,
    creditCardCommitmentRate: 3.0,
    minLivingSingle: 2500,
    minLivingCouple: 3700,
    extraPerDependant: 900,
    maxDti: 6,
  },
  {
    code: 'B',
    name: 'Lender B',
    interestRate: 5.89,
    assessmentBuffer: 3.0,
    rentalIncomeShare: 75,
    creditCardCommitmentRate: 3.8,
    minLivingSingle: 2700,
    minLivingCouple: 4000,
    extraPerDependant: 1000,
    maxDti: 7,
  },
  {
    code: 'C',
    name: 'Lender C',
    interestRate: 6.29,
    assessmentBuffer: 2.5,
    rentalIncomeShare: 85,
    creditCardCommitmentRate: 3.0,
    minLivingSingle: 2400,
    minLivingCouple: 3500,
    extraPerDependant: 800,
    maxDti: 6,
  },
];

async function main() {
  for (const lender of LENDERS) {
    await prisma.lenderRule.upsert({
      where: { code: lender.code },
      update: lender,
      create: lender,
    });
  }

  console.log(`Seeded ${LENDERS.length} lender rules (A, B, C).`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });