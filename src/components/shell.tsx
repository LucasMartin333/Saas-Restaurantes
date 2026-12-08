"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { UserProvider } from "@/components/user-context";
import { NAV, canManageTeam } from "@/lib/permissions";
import { useRestaurant } from "@/lib/store";
import type { SessionUser } from "@/lib/types";
import { VENUE } from "@/lib/venue";

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const { reset } = useRestaurant();
  const links = NAV.filter((item) => item.roles.includes(user.role));

  return (
    <UserProvider user={user}>
      <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto bg-lake-dark text-sand md:flex">
          <div className="px-5 py-6">
            <p className="font-display text-3xl leading-none">{VENUE.product}</p>
            <p className="mt-2 text-sm text-sand/75">{VENUE.name}</p>
            <p className="text-xs text-sand/55">{VENUE.address}</p>
          </div>
          <nav className="flex flex-1 flex-col gap-1 px-3">
            {links.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2 text-sm ${active ? "bg-white/15 text-white" : "text-sand/80 hover:bg-white/10"}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="px-5 py-5 text-xs text-sand/50">Datos de muestra en este navegador</div>
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-20 border-b border-line bg-sand/95 backdrop-blur">
            <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted">
                  {user.title} · {user.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {canManageTeam(user.role) ? (
                  <button
                    type="button"
                    className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs"
                    onClick={() => {
                      if (window.confirm("Se restaura el salón de muestra. Los Gmail que hayas dado de alta siguen pudiendo entrar.")) {
                        reset();
                      }
                    }}
                  >
                    Restaurar muestra
                  </button>
                ) : null}
                <form action={logoutAction}>
                  <button type="submit" className="rounded-full bg-ink px-3 py-1.5 text-xs text-sand">
                    Salir
                  </button>
                </form>
              </div>
            </div>
            <nav className="flex gap-2 overflow-x-auto px-4 pb-3 md:hidden">
              {links.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs ${active ? "bg-lake text-white" : "bg-paper text-ink"}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </header>
          <main className="px-4 py-5 md:px-8 md:py-7">{children}</main>
        </div>
      </div>
    </UserProvider>
  );
}
