import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import path from 'node:path';

const dbPath = path.resolve(process.cwd(), 'dev.db');
const adapter = new PrismaBetterSqlite3({ url: dbPath });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Create team
  const team = await prisma.team.upsert({
    where: { id: 'team-default' },
    update: {},
    create: {
      id: 'team-default',
      name: 'Team Muru',
    },
  });
  console.log('Team:', team.name);

  // Create athlete: Muru
  const muru = await prisma.athlete.upsert({
    where: { email: 'muru@triathlon.dev' },
    update: {},
    create: {
      name: 'Muru',
      email: 'muru@triathlon.dev',
      weightKg: 67.5,
      ftp: 280,
      cp: 275,
      wPrime: 22000,
      maxHR: 185,
      lthr: 168,
      restingHR: 42,
      vo2max: 62.5,
      teamId: team.id,
    },
  });
  console.log('Athlete:', muru.name, `(FTP ${muru.ftp}, ${muru.weightKg}kg)`);
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
