import type { Role } from "@/lib/types";

export type DemoAccount = {
  id: string;
  email: string;
  password: string;
  name: string;
  role: Role;
  title: string;
  hint: string;
};

/** Credenciales visibles a propósito: son la llave de la visita comercial. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "user-dueno",
    email: "dueno.muelle@gmail.com",
    password: "Costa2026",
    name: "Valentina Ríos",
    role: "DUENO",
    title: "Dueña",
    hint: "Ve el turno completo y da de alta al equipo",
  },
  {
    id: "user-encargado",
    email: "sala.muelle@gmail.com",
    password: "Sala2026",
    name: "Martín Leiva",
    role: "ENCARGADO",
    title: "Encargado de salón",
    hint: "Mueve mesas, reservas y puede cobrar",
  },
  {
    id: "user-mozo",
    email: "mozo.muelle@gmail.com",
    password: "Mozo2026",
    name: "Lucía Ferreyra",
    role: "MOZO",
    title: "Moza",
    hint: "Toma comandas y pide la cuenta",
  },
  {
    id: "user-cocina",
    email: "cocina.muelle@gmail.com",
    password: "Cocina2026",
    name: "Hugo Benítez",
    role: "COCINA",
    title: "Jefe de cocina",
    hint: "Solo el pase: tiempos, listo y agotados",
  },
  {
    id: "user-caja",
    email: "caja.muelle@gmail.com",
    password: "Caja2026",
    name: "Paula Quiroga",
    role: "CAJA",
    title: "Caja",
    hint: "Cobra, propina y arqueo",
  },
];
