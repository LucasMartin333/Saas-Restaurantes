import { cookies } from "next/headers";
import { accountIsActive, SESSION_COOKIE, STAFF_COOKIE, verifySession } from "@/lib/session";

export async function getCurrentUser() {
  const jar = await cookies();
  const session = verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  if (!accountIsActive(session, jar.get(STAFF_COOKIE)?.value)) return null;
  return session;
}
