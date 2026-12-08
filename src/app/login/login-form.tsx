"use client";

import { useActionState, useState, useTransition } from "react";
import { loginAction, type LoginState } from "@/actions/auth";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { ROLE_LABEL } from "@/lib/types";
import { VENUE } from "@/lib/venue";

const initial: LoginState = {};

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initial);
  const [pendingQuick, startQuick] = useTransition();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_ACCOUNTS[0].password);
  const [show, setShow] = useState(false);
  const busy = pending || pendingQuick;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden bg-lake-dark text-sand lg:flex lg:flex-col lg:justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_0%_100%,rgba(198,91,40,0.45),transparent_55%),radial-gradient(700px_300px_at_100%_0%,rgba(255,255,255,0.12),transparent_40%)]" />
        <div className="relative px-12 pt-12">
          <p className="font-display text-5xl">{VENUE.product}</p>
          <p className="mt-4 max-w-md text-lg text-sand/80">{VENUE.tagline}</p>
        </div>
        <div className="relative px-12 pb-12">
          <p className="font-display text-3xl">{VENUE.name}</p>
          <p className="mt-2 text-sand/75">{VENUE.kind}</p>
          <p className="text-sm text-sand/60">{VENUE.address}</p>
          <ul className="mt-6 max-w-md space-y-2 text-sm text-sand/80">
            <li>Salón con terraza, mesas y cuentas abiertas.</li>
            <li>La comanda llega al pase de cocina en el mismo navegador.</li>
            <li>Caja con QR, propina y arqueo del turno.</li>
          </ul>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <p className="font-display text-4xl lg:hidden">{VENUE.product}</p>
          <h1 className="font-display text-3xl tracking-tight">Entrá a la demo</h1>
          <p className="mt-2 text-sm text-muted">
            Cada rol ve lo que vería en el turno. Elegí uno y recorré {VENUE.name} como si ya fuera el sistema del local.
          </p>
          <form action={formAction} className="mt-6 space-y-4">
            <input type="hidden" name="next" value={nextPath} />
            <label className="block text-sm">
              Gmail
              <input
                className="field mt-1"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="block text-sm">
              Contraseña
              <span className="relative mt-1 block">
                <input
                  className="field pr-16"
                  name="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted"
                  onClick={() => setShow((value) => !value)}
                >
                  {show ? "Ocultar" : "Ver"}
                </button>
              </span>
            </label>
            {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-lake px-4 py-3 text-sm font-medium text-white disabled:opacity-60">
              {busy ? "Entrando…" : "Entrar"}
            </button>
          </form>
          <div className="mt-6 space-y-2">
            <p className="text-xs tracking-wide text-muted uppercase">Cuentas para la visita</p>
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.id}
                type="button"
                disabled={busy}
                className="card flex w-full items-start justify-between gap-3 px-3 py-3 text-left hover:border-lake"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  const data = new FormData();
                  data.set("email", account.email);
                  data.set("password", account.password);
                  data.set("next", nextPath);
                  startQuick(() => {
                    formAction(data);
                  });
                }}
              >
                <span>
                  <span className="block text-sm font-medium">{ROLE_LABEL[account.role]} · {account.name}</span>
                  <span className="mt-0.5 block text-xs text-muted">{account.hint}</span>
                </span>
                <span className="shrink-0 text-xs text-lake">{account.password}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
