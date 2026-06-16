import { cookies, headers } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@prisma/client";
import { ActionError } from "@/lib/action-errors";
import {
  canManage,
  canView,
  getRoleLabel,
  type ManageAction,
  type ManageResource,
  type ViewResource,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const sessionCookieName = "campus_club_session";
export const sessionMaxAgeSeconds = 60 * 60 * 8;

type SessionPayload = {
  userId: number;
  exp: number;
};

const baseSessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
};

function parseSecureCookieOverride() {
  const value = process.env.SESSION_COOKIE_SECURE?.trim().toLowerCase();

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  return null;
}

function originUsesHttps(origin: string | null) {
  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).protocol === "https:";
  } catch {
    return false;
  }
}

async function shouldUseSecureSessionCookie() {
  const override = parseSecureCookieOverride();

  if (override !== null) {
    return override;
  }

  const headerStore = await headers();
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();

  if (forwardedProto) {
    return forwardedProto === "https";
  }

  const forwarded = headerStore.get("forwarded")?.toLowerCase();
  if (forwarded?.includes("proto=https")) {
    return true;
  }

  if (originUsesHttps(headerStore.get("origin")) || originUsesHttps(headerStore.get("referer"))) {
    return true;
  }

  return headerStore.get("host")?.endsWith(":443") ?? false;
}

async function getSessionCookieOptions() {
  return {
    ...baseSessionCookieOptions,
    secure: await shouldUseSecureSessionCookie(),
  };
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET ?? process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;

  if (secret) {
    return secret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production.");
  }

  return "campus-club-system-development-session-secret";
}

function signSessionData(data: string) {
  return createHmac("sha256", getSessionSecret()).update(data).digest();
}

function encodePayload(payload: SessionPayload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(data: string) {
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as Partial<SessionPayload>;
  } catch {
    return null;
  }
}

function hasValidSignature(data: string, signature: string) {
  const expected = signSessionData(data);
  const actual = Buffer.from(signature, "base64url");

  if (actual.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(actual, expected);
}

function createSessionToken(userId: number) {
  const payload = encodePayload({
    userId,
    exp: Math.floor(Date.now() / 1000) + sessionMaxAgeSeconds,
  });
  const signature = signSessionData(payload).toString("base64url");

  return `${payload}.${signature}`;
}

function verifySessionToken(token: string | undefined) {
  if (!token) {
    return null;
  }

  const [payloadData, signature, extra] = token.split(".");
  if (!payloadData || !signature || extra !== undefined) {
    return null;
  }

  try {
    if (!hasValidSignature(payloadData, signature)) {
      return null;
    }
  } catch {
    return null;
  }

  const payload = decodePayload(payloadData);
  if (
    !payload ||
    typeof payload.userId !== "number" ||
    !Number.isInteger(payload.userId) ||
    payload.userId <= 0 ||
    typeof payload.exp !== "number" ||
    !Number.isInteger(payload.exp) ||
    payload.exp <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  return { userId: payload.userId, exp: payload.exp };
}

export async function setSessionCookie(userId: number) {
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, createSessionToken(userId), {
    ...(await getSessionCookieOptions()),
    maxAge: sessionMaxAgeSeconds,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, "", {
    ...(await getSessionCookieOptions()),
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = verifySessionToken(cookieStore.get(sessionCookieName)?.value);

  if (!session) {
    return null;
  }

  try {
    return await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, username: true, name: true, role: true },
    });
  } catch {
    return null;
  }
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new ActionError("请先登录后再操作。");
  }

  return user;
}

export async function requireRole(...roles: UserRole[]) {
  const user = await requireCurrentUser();

  if (!roles.includes(user.role)) {
    throw new ActionError(`当前账号角色为${getRoleLabel(user.role)}，无权执行该操作。`);
  }

  return user;
}

export async function requireAdmin() {
  return requireRole("ADMIN");
}

export async function requireCanView(resource: ViewResource) {
  const user = await requireCurrentUser();

  if (!canView(user, resource)) {
    throw new ActionError(`当前账号角色为${getRoleLabel(user.role)}，无权访问该模块。`);
  }

  return user;
}

export async function requireCanManage(resource: ManageResource, action: ManageAction) {
  const user = await requireCurrentUser();

  if (!canManage(user, resource, action)) {
    throw new ActionError(`当前账号角色为${getRoleLabel(user.role)}，无权执行该操作。`);
  }

  return user;
}
