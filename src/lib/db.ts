import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

declare global {
  // allow global `var` declaration
  var __db: PrismaClient | undefined;
}

const createPrismaClient = () => {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set');
  }
  
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
};

const prismaClient = global.__db ?? (process.env.DATABASE_URL ? createPrismaClient() : undefined);

if (process.env.NODE_ENV !== 'production' && prismaClient) {
  global.__db = prismaClient;
}

if (!prismaClient) {
  throw new Error('PrismaClient could not be initialized. Ensure DATABASE_URL is set.');
}

export const db = prismaClient;
