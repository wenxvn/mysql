import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const sessionCookieName = "campus_club_session";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const rawId = cookieStore.get(sessionCookieName)?.value;

  if (!rawId) {
    return null;
  }

  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return null;
  }

  try {
    return await prisma.user.findUnique({
      where: { id },
      select: { id: true, username: true, name: true, role: true },
    });
  } catch {
    return null;
  }
}
