"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createStaffAction, removeStaffAction, type StaffState } from "@/actions/auth";
import { assignableRoles } from "@/lib/permissions";
import { ROLE_LABEL, type PublicStaff, type Role } from "@/lib/types";

export function TeamScreen({ staff, actorRole }: { staff: PublicStaff[]; actorRole: Role }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createStaffAction, {} as StaffState);
  const roles = assignableRoles(actorRole);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="card divide-y divide-line">
        {staff.map((person) => (
          <div key={person.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium">{person.name}</p>
              <p className="text-xs text-muted">{person.email} · {ROLE_LABEL[person.role]}{person.seeded ? " · cuenta de la demo" : ""}</p>
            </div>
            {person.seeded ? null : (
              <form action={removeStaffAction}>
                <input type="hidden" name="id" value={person.id} />
                <button className="text-xs text-danger" type="submit">Quitar acceso</button>
              </form>
            )}
          </div>
        ))}
      </div>
      <form action={action} className="card h-fit space-y-3 p-4">
        <h2 className="font-medium">Dar de alta un Gmail</h2>
        <p className="text-xs text-muted">Igual que en el sistema de AMG: la persona entra con el correo y la contraseña que le cargás. La clave se guarda cifrada, no en texto.</p>
        <input className="field" name="name" placeholder="Nombre" required />
        <input className="field" name="email" type="email" placeholder="nombre@gmail.com" required />
        <input className="field" name="password" type="password" placeholder="Contraseña" required minLength={8} />
        <select className="field" name="role" defaultValue={roles[0]}>
          {roles.map((role) => (
            <option key={role} value={role}>{ROLE_LABEL[role]}</option>
          ))}
        </select>
        {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
        {state.ok ? <p className="text-sm text-ok">{state.ok}</p> : null}
        <button className="w-full rounded-xl bg-lake px-3 py-2 text-sm text-white disabled:opacity-60" disabled={pending} type="submit">
          {pending ? "Guardando…" : "Crear acceso"}
        </button>
      </form>
    </div>
  );
}
