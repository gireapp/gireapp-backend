import { PrismaClient } from '@prisma/client';
import { withNeonConnectionTimeouts } from './database-url';

const rawDatabaseUrl = process.env.DATABASE_URL;
const datasourceUrl = rawDatabaseUrl ? withNeonConnectionTimeouts(rawDatabaseUrl) : undefined;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    // 'query' is intentionally excluded — it logs raw SQL with bound
    // parameter values (emails, tokens, etc.) in plaintext.
    log: ['error', 'warn'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
