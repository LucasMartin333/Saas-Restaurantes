import { createHmac, timingSafeEqual } from "node:crypto";
import { SEED_USERS } from "@/lib/seed-users.server";
import type { SessionUser, StoredStaff } from "@/lib/types";

export const SESSION_COOKIE = "orilla_session";
export const STAFF_COOKIE = "orilla_staff";
export const SESSION_TTL = 60 * 60 * 12;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (value && value.length >= 16) return value;
  return "orilla-demo-secreto-de-desarrollo";
}

function sign(body: string) {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function pack(payload: unknown) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function unpack<T>(token: string | undefined | null): T | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!safeEqual(signature, sign(body))) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function signSession(user: Omit<SessionUser, "exp">, now = Date.now()) {
  const payload: SessionUser = { ...user, exp: Math.floor(now / 1000) + SESSION_TTL };
  return pack(payload);
}

export function verifySession(token: string | undefined | null, now = Date.now()): SessionUser | null {
  const payload = unpack<SessionUser>(token);
  if (!payload?.id || !payload.email || !payload.role || !payload.name) return null;
  if (payload.exp < Math.floor(now / 1000)) return null;
  return payload;
}

export function readStaff(token: string | undefined | null): StoredStaff[] {
  const list = unpack<StoredStaff[]>(token);
  if (!Array.isArray(list)) return [];
  return list.filter((user) => user?.id && user.email && user.passwordHash && user.seeded === false && user.active !== undefined);
}

export function accountIsActive(session: SessionUser, staffToken: string | undefined | null) {
  if (SEED_USERS.some((user) => user.id === session.id && user.active)) return true;
  return readStaff(staffToken).some((user) => user.id === session.id && user.active);
}

export function cookieBase() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
