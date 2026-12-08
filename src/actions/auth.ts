"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { canManageTeam } from "@/lib/permissions";
import { DUMMY_HASH, SEED_USERS } from "@/lib/seed-users.server";
import {
  cookieBase,
  pack,
  readStaff,
  SESSION_COOKIE,
  SESSION_TTL,
  signSession,
  STAFF_COOKIE,
  verifySession,
} from "@/lib/session";
import { ROLE_LABEL, type PublicStaff, type Role, type StoredStaff } from "@/lib/types";
import { parseNewStaff, safeNextPath } from "@/lib/validation";

export type LoginState = { error?: string };
export type StaffState = { error?: string; ok?: string };

const attempts = new Map<string, { count: number; until: number }>();

export async function resetLoginAttempts() {
  attempts.clear();
}

function tooMany(email: string, now: number) {
  const entry = attempts.get(email);
  return Boolean(entry && entry.count >= 5 && entry.until > now);
}

function registerFailure(email: string, now: number) {
  const entry = attempts.get(email);
  if (!entry || entry.until <= now) {
    attempts.set(email, { count: 1, until: now + 5 * 60_000 });
    return;
  }
  entry.count += 1;
}

async function directory(token: string | undefined) {
  return [...SEED_USERS, ...readStaff(token)];
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextPath = safeNextPath(String(formData.get("next") ?? "/"));
  const now = Date.now();

  if (tooMany(email, now)) {
    return { error: "Demasiados intentos. Esperá cinco minutos e intentá de nuevo." };
  }

  const jar = await cookies();
  const users = await directory(jar.get(STAFF_COOKIE)?.value);
  const user = users.find((item) => item.email === email && item.active);
  const hash = user?.passwordHash ?? DUMMY_HASH;
  const valid = await bcrypt.compare(password, hash);

  if (!user || !valid) {
    registerFailure(email, now);
    return { error: "No pudimos entrar con ese Gmail y contraseña." };
  }

  attempts.delete(email);
  const token = signSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    title: user.title,
  });
  jar.set(SESSION_COOKIE, token, { ...cookieBase(), maxAge: SESSION_TTL });
  redirect(nextPath);
}

export async function logoutAction() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function listStaff(): Promise<PublicStaff[]> {
  const session = await requireTeam();
  if (!session) return [];
  const jar = await cookies();
  const extra = readStaff(jar.get(STAFF_COOKIE)?.value).map(toPublic);
  const seeded = SEED_USERS.map((user) => toPublic({ ...user, seeded: true }));
  return [...seeded, ...extra];
}

function toPublic(user: { id: string; email: string; name: string; role: Role; title: string; active: boolean; seeded: boolean }): PublicStaff {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    title: user.title,
    active: user.active,
    seeded: user.seeded,
  };
}

async function requireTeam() {
  const jar = await cookies();
  const session = verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session || !canManageTeam(session.role)) return null;
  return session;
}

export async function createStaffAction(_prev: StaffState, formData: FormData): Promise<StaffState> {
  const session = await requireTeam();
  if (!session) return { error: "No podés dar de alta personal con este usuario." };

  const parsed = parseNewStaff({
    actorRole: session.role,
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    role: String(formData.get("role") ?? ""),
  });
  if (!parsed.ok) return { error: parsed.error };

  const jar = await cookies();
  const current = readStaff(jar.get(STAFF_COOKIE)?.value);
  const emailTaken =
    current.some((user) => user.email === parsed.value.email) ||
    SEED_USERS.some((user) => user.email === parsed.value.email) ||
    DEMO_ACCOUNTS.some((user) => user.email === parsed.value.email);
  if (emailTaken) return { error: "Ese Gmail ya tiene acceso." };
  if (current.length >= 8) return { error: "La demo guarda hasta 8 altas nuevas en este navegador." };

  const passwordHash = await bcrypt.hash(parsed.value.password, 12);
  const next: StoredStaff[] = [
    ...current,
    {
      id: crypto.randomUUID(),
      email: parsed.value.email,
      name: parsed.value.name,
      role: parsed.value.role,
      title: ROLE_LABEL[parsed.value.role],
      active: true,
      seeded: false,
      passwordHash,
    },
  ];
  const token = pack(next);
  if (token.length > 3800) return { error: "No entra otro usuario en la sesión de esta demo." };

  jar.set(STAFF_COOKIE, token, { ...cookieBase(), maxAge: 60 * 60 * 24 * 30 });
  revalidatePath("/equipo");
  return { ok: `${parsed.value.name} ya puede entrar con su Gmail.` };
}

export async function removeStaffAction(formData: FormData) {
  const session = await requireTeam();
  if (!session) return;
  const id = String(formData.get("id") ?? "");
  if (!id || id === session.id || SEED_USERS.some((user) => user.id === id)) return;
  const jar = await cookies();
  const next = readStaff(jar.get(STAFF_COOKIE)?.value).filter((user) => user.id !== id);
  if (next.length === 0) {
    jar.delete(STAFF_COOKIE);
  } else {
    jar.set(STAFF_COOKIE, pack(next), { ...cookieBase(), maxAge: 60 * 60 * 24 * 30 });
  }
  revalidatePath("/equipo");
}
