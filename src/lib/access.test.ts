import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { canVoidItem, isRouteAllowed } from "@/lib/permissions";
import { SEED_USERS } from "@/lib/seed-users.server";
import { pack, readStaff, signSession, verifySession } from "@/lib/session";
import { isGmail, parseNewStaff } from "@/lib/validation";

describe("acceso", () => {
  it("cada cuenta de la visita coincide con su hash", async () => {
    expect(DEMO_ACCOUNTS).toHaveLength(SEED_USERS.length);
    for (const account of DEMO_ACCOUNTS) {
      const seed = SEED_USERS.find((user) => user.id === account.id);
      expect(seed?.email).toBe(account.email);
      expect(isGmail(account.email)).toBe(true);
      expect(await bcrypt.compare(account.password, seed!.passwordHash)).toBe(true);
      expect(await bcrypt.compare("otra-clave", seed!.passwordHash)).toBe(false);
    }
  });

  it("firma la sesión y rechaza una cookie alterada", () => {
    const token = signSession({
      id: "user-mozo",
      email: "mozo.muelle@gmail.com",
      name: "Lucía Ferreyra",
      role: "MOZO",
      title: "Moza",
    });
    expect(verifySession(token)?.role).toBe("MOZO");
    expect(verifySession(`${token}x`)).toBeNull();
    const expired = signSession(
      { id: "user-mozo", email: "mozo.muelle@gmail.com", name: "Lucía", role: "MOZO", title: "Moza" },
      Date.now() - 13 * 60 * 60 * 1000,
    );
    expect(verifySession(expired)).toBeNull();
  });

  it("el alta solo acepta gmail y el rol que corresponde", () => {
    expect(parseNewStaff({ actorRole: "MOZO", name: "Ana", email: "ana@gmail.com", password: "Ana12345", role: "CAJA" }).ok).toBe(false);
    expect(parseNewStaff({ actorRole: "ENCARGADO", name: "Ana", email: "ana@hotmail.com", password: "Ana12345", role: "MOZO" }).ok).toBe(false);
    const created = parseNewStaff({ actorRole: "DUENO", name: "Ana Paz", email: "Ana.Paz@gmail.com", password: "Ana12345", role: "MOZO" });
    expect(created.ok && created.value.email).toBe("ana.paz@gmail.com");
  });

  it("el mozo no anula lo que ya está en cocina", () => {
    expect(canVoidItem("MOZO", "borrador")).toBe(true);
    expect(canVoidItem("MOZO", "en_cocina")).toBe(false);
    expect(canVoidItem("COCINA", "en_cocina")).toBe(true);
    expect(canVoidItem("CAJA", "borrador")).toBe(false);
  });

  it("cocina no entra a caja y un alta firmada se puede leer", () => {
    expect(isRouteAllowed("/caja", "COCINA")).toBe(false);
    expect(isRouteAllowed("/cocina", "COCINA")).toBe(true);
    expect(isRouteAllowed("/reportes", "MOZO")).toBe(false);
    const token = pack([
      {
        id: "extra",
        email: "nuevo.mozo@gmail.com",
        name: "Nuevo",
        role: "MOZO",
        title: "Mozo",
        active: true,
        seeded: false,
        passwordHash: "hash",
      },
    ]);
    expect(readStaff(token)).toHaveLength(1);
    expect(readStaff(`${token}roto`)).toHaveLength(0);
  });
});
