import type { ItemStatus, Role } from "@/lib/types";

const RULES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/salon", roles: ["DUENO", "ENCARGADO", "MOZO", "CAJA"] },
  { prefix: "/cocina", roles: ["DUENO", "ENCARGADO", "COCINA"] },
  { prefix: "/caja", roles: ["DUENO", "ENCARGADO", "CAJA"] },
  { prefix: "/llevar", roles: ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"] },
  { prefix: "/carta", roles: ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"] },
  { prefix: "/reservas", roles: ["DUENO", "ENCARGADO", "MOZO"] },
  { prefix: "/reportes", roles: ["DUENO", "ENCARGADO"] },
  { prefix: "/equipo", roles: ["DUENO", "ENCARGADO"] },
];

export function isRouteAllowed(pathname: string, role: Role) {
  if (pathname === "/") return true;
  const rule = RULES.find((item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`));
  if (!rule) return false;
  return rule.roles.includes(role);
}

export function canCharge(role: Role) {
  return role === "DUENO" || role === "ENCARGADO" || role === "CAJA";
}

export function canTakeOrder(role: Role) {
  return role === "DUENO" || role === "ENCARGADO" || role === "MOZO";
}

export function canVoidItem(role: Role, status: ItemStatus) {
  if (status === "cancelado" || status === "entregado") return false;
  if (status === "en_cocina" || status === "listo") return canRunKitchen(role);
  return canTakeOrder(role);
}

export function canRunKitchen(role: Role) {
  return role === "DUENO" || role === "ENCARGADO" || role === "COCINA";
}

export function canEditMenu(role: Role) {
  return role === "DUENO" || role === "ENCARGADO" || role === "COCINA";
}

export function canSeeMoney(role: Role) {
  return role === "DUENO" || role === "ENCARGADO" || role === "CAJA";
}

export function canManageTeam(role: Role) {
  return role === "DUENO" || role === "ENCARGADO";
}

export function assignableRoles(actor: Role): Role[] {
  if (actor === "DUENO") return ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"];
  if (actor === "ENCARGADO") return ["MOZO", "COCINA", "CAJA"];
  return [];
}

export const NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/", label: "Hoy", roles: ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"] },
  { href: "/salon", label: "Salón", roles: ["DUENO", "ENCARGADO", "MOZO", "CAJA"] },
  { href: "/cocina", label: "Cocina", roles: ["DUENO", "ENCARGADO", "COCINA"] },
  { href: "/caja", label: "Caja", roles: ["DUENO", "ENCARGADO", "CAJA"] },
  { href: "/llevar", label: "Para llevar", roles: ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"] },
  { href: "/carta", label: "Carta", roles: ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"] },
  { href: "/reservas", label: "Reservas", roles: ["DUENO", "ENCARGADO", "MOZO"] },
  { href: "/reportes", label: "Reportes", roles: ["DUENO", "ENCARGADO"] },
  { href: "/equipo", label: "Equipo", roles: ["DUENO", "ENCARGADO"] },
];
