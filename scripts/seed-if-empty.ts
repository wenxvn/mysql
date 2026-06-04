import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [userCount, studentCount] = await Promise.all([prisma.user.count(), prisma.student.count()]);
  await prisma.$disconnect();

  if (userCount > 0 && studentCount >= 20) {
    console.log("Seed skipped: database already has enough demo records.");
    return;
  }

  console.log("Demo data is missing or too small. Running seed data...");
  const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
  const result = spawnSync(npmCommand, ["run", "db:seed"], { stdio: "inherit" });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
