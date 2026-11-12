import "dotenv/config";
import { prisma } from "./config/prisma.js";

async function main(): Promise<void> {
  await prisma.$connect();

  const result = await prisma.$queryRaw<
    Array<{ result: number }>
  >`SELECT 1 AS result`;

  console.log("Database connection successful.");
  console.log("Query result:", result[0]?.result);
} 

main()
  .catch((error: unknown) => {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });