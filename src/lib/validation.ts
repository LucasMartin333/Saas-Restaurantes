import { assignableRoles } from "@/lib/permissions";
import { ROLES, type Role } from "@/lib/types";

const GMAIL = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@gmail\.com$/;

export function cleanText(value: unknown, max: number) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

export function isGmail(email: string) {
  return email.length <= 80 && GMAIL.test(email);
}

export function passwordIssue(password: string) {
  if (password.length < 8 || password.length > 72) return "La contraseña necesita entre 8 y 72 caracteres.";
  if (!/[a-záéíóúñ]/i.test(password) || !/\d/.test(password)) {
    return "La contraseña necesita letras y al menos un número.";
  }
  return null;
}

export function safeNextPath(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  return value;
}

export function parseNewStaff(input: {
  actorRole: Role;
  name: string;
  email: string;
  password: string;
  role: string;
}) {
  const name = cleanText(input.name, 60);
  const email = cleanText(input.email, 80).toLowerCase();
  const password = String(input.password ?? "");
  const allowed = assignableRoles(input.actorRole);
  if (name.length < 2) return { ok: false as const, error: "Escribí el nombre de quien va a entrar." };
  if (!isGmail(email)) return { ok: false as const, error: "El acceso de esta demo usa una cuenta @gmail.com." };
  const issue = passwordIssue(password);
  if (issue) return { ok: false as const, error: issue };
  if (!ROLES.includes(input.role as Role) || !allowed.includes(input.role as Role)) {
    return { ok: false as const, error: "Ese rol no se puede asignar desde tu usuario." };
  }
  return {
    ok: true as const,
    value: { name, email, password, role: input.role as Role },
  };
}
