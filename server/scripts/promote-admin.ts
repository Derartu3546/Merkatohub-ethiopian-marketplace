import "dotenv/config";
import { prisma } from "../src/config/prisma.js";

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!email) {
    throw new Error(
      "Set ADMIN_EMAIL to the email of an existing registered account."
    );
  }

  const user = await prisma.user.update({
    where: { email },
    data: { role: "ADMIN" },
    select: {
      id: true,
      email: true,
      role: true
    }
  });

  console.log("Administrator role assigned:");
  console.log(user);
}

main()
  .catch((error: unknown) => {
    console.error("Could not promote administrator:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });