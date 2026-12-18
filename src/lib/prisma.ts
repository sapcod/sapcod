import { PrismaClient } from '@prisma/client';

const resolvedDbUrl =
  process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('mysql://')
    ? process.env.DATABASE_URL
    : 'mysql://root:password@127.0.0.1:3306/sapcod';
process.env.DATABASE_URL = resolvedDbUrl;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolvedDbUrl,
      },
    },
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
