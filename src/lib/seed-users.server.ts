import type { Role } from "@/lib/types";

export type SeedUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  title: string;
  active: boolean;
  seeded: true;
  passwordHash: string;
};

/** Hashes bcrypt de las cuentas de visita. Las claves en claro solo están en la pantalla de ingreso. */
export const SEED_USERS: SeedUser[] = [
  {
    id: "user-dueno",
    email: "dueno.muelle@gmail.com",
    name: "Valentina Ríos",
    role: "DUENO",
    title: "Dueña",
    active: true,
    seeded: true,
    passwordHash: "$2a$12$nTj7778HSFTMCBIIj00evu94vyDgCH7mHRawBYSXhYXFXFRi8kKTG",
  },
  {
    id: "user-encargado",
    email: "sala.muelle@gmail.com",
    name: "Martín Leiva",
    role: "ENCARGADO",
    title: "Encargado de salón",
    active: true,
    seeded: true,
    passwordHash: "$2a$12$QtrIHIMQa1InApBae.8a7OGFSWCTCJWzDNqH/hQ.rZ033f4jPyS8u",
  },
  {
    id: "user-mozo",
    email: "mozo.muelle@gmail.com",
    name: "Lucía Ferreyra",
    role: "MOZO",
    title: "Moza",
    active: true,
    seeded: true,
    passwordHash: "$2a$12$y19XrJzlgenJSaOkyrpSIOwKozYQle7TlZABGEVLpHrrcVgeWTav2",
  },
  {
    id: "user-cocina",
    email: "cocina.muelle@gmail.com",
    name: "Hugo Benítez",
    role: "COCINA",
    title: "Jefe de cocina",
    active: true,
    seeded: true,
    passwordHash: "$2a$12$rskjB/9/RcLUKfE1WK20pexZE4xM3Iif2NcCT7hMKJaFN.cPSgPyi",
  },
  {
    id: "user-caja",
    email: "caja.muelle@gmail.com",
    name: "Paula Quiroga",
    role: "CAJA",
    title: "Caja",
    active: true,
    seeded: true,
    passwordHash: "$2a$12$J0w0NhXMD1nu9UOH5QUfD.fBEa9pfishDzcTvQo.RpZpQ2XauYXEm",
  },
];

export const DUMMY_HASH = "$2a$12$QQVJcJac2C2riXagWPJKv.q2BdTdgwvxtNliOwUis9LDH/Wzy8Kc.";
