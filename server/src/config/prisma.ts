import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing from server/.env");
}

const adapter = new PrismaPg({
  connectionString,
  max: 10,
  connectionTimeoutMillis: 20_000,
  idleTimeoutMillis: 30_000
});

export const prisma = new PrismaClient({
  adapter,
  transactionOptions: { maxWait: 15_000, timeout: 20_000 }
});