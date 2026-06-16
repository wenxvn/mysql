import { spawnSync } from "node:child_process";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function ensureTeacherUser() {
  const teacher = await prisma.user.findUnique({ where: { username: "teacher" }, select: { id: true } });
  if (teacher) {
    return false;
  }

  await prisma.user.create({
    data: {
      username: "teacher",
      passwordHash: await bcrypt.hash("teacher123", 10),
      name: "审核演示教师",
      role: "TEACHER",
    },
  });

  return true;
}

async function main() {
  const [userCount, studentCount] = await Promise.all([prisma.user.count(), prisma.student.count()]);

  if (userCount > 0 && studentCount >= 20) {
    const createdTeacher = await ensureTeacherUser();
    await prisma.$disconnect();

    if (createdTeacher) {
      console.log("Added demo teacher user: teacher / teacher123.");
    }

    console.log("Seed skipped: database already has enough demo records.");
    return;
  }

  await prisma.$disconnect();

  console.log("Demo data is missing or too small. Running seed data...");
  const isWindows = process.platform === "win32";
  const result = spawnSync(isWindows ? "cmd.exe" : "npm", isWindows ? ["/d", "/s", "/c", "npm run db:seed"] : ["run", "db:seed"], {
    stdio: "inherit",
  });

  if (result.error) {
    console.error(`Failed to start seed command: ${result.error.message}`);
    process.exit(1);
  }

  if (result.status !== 0) {
    if (result.signal) {
      console.error(`Seed command was terminated by signal: ${result.signal}`);
    } else {
      console.error(`Seed command exited with status: ${result.status ?? "unknown"}`);
    }
    process.exit(result.status ?? 1);
  }
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
