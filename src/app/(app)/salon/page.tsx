"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { balance, isOpenOrder } from "@/lib/billing";
import { minutesBetween, money, SECTOR_LABEL, STATUS_LABEL } from "@/lib/format";
import { canTakeOrder } from "@/lib/permissions";
import { useRestaurant } from "@/lib/store";
import type { Sector, Table, TableStatus } from "@/lib/types";

const SECTORS: Sector[] = ["terraza", "salon", "barra"];

const TONE: Record<TableStatus, string> = {
  libre: "border-line bg-paper",
  ocupada: "border-sunset/40 bg-[#fff1e8]",
  cuenta: "border-gold/50 bg-[#fff7e4]",
  reservada: "border-lake/30 bg-foam",
  sucia: "border-line bg-sand",
};

export default function SalonPage() {
  const user = useUser();
  const router = useRouter();
  const { ready, state, dispatch } = useRestaurant();
  const [opening, setOpening] = useState<Table | null>(null);
  const [guests, setGuests] = useState(2);
  const [mine, setMine] = useState(false);

  if (!ready || !state) return <LoadingCopy />;

  const visible = mine ? state.tables.filter((table) => table.waiterName === user.name || table.status === "libre" || table.status === "reservada") : state.tables;

  return (
    <Screen
      title="Salón"
      subtitle="Terraza sobre la costanera, salón y barra. El estado de cada mesa es lo que el mozo y la caja tienen que ver de un vistazo."
      action={
        <button type="button" className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs" onClick={() => setMine((value) => !value)}>
          {mine ? "Ver todo el salón" : "Priorizar mis mesas"}
        </button>
      }
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(STATUS_LABEL) as TableStatus[]).map((status) => (
          <span key={status} className={`rounded-full border px-2.5 py-1 text-xs ${TONE[status]}`}>{STATUS_LABEL[status]}</span>
        ))}
      </div>
      <div className="space-y-6">
        {SECTORS.map((sector) => (
          <section key={sector}>
            <h2 className="mb-3 text-sm font-medium tracking-wide text-muted uppercase">{SECTOR_LABEL[sector]}</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {visible.filter((table) => table.sector === sector).map((table) => {
                const order = state.orders.find((item) => item.tableId === table.id && isOpenOrder(item));
                const unsent = order?.items.filter((item) => item.status === "borrador").length ?? 0;
                const reservation = state.reservations.find((item) => item.tableId === table.id && (item.status === "confirmada" || item.status === "espera"));
                return (
                  <article key={table.id} className={`rounded-2xl border p-3 ${TONE[table.status]}`}>
                    <div className="flex items-start justify-between">
                      <p className="font-display text-2xl">{table.name}</p>
                      <p className="text-xs text-muted">{table.seats} lug.</p>
                    </div>
                    <p className="mt-1 text-xs font-medium">{STATUS_LABEL[table.status]}</p>
                    {table.guests ? <p className="mt-2 text-xs text-muted">{table.guests} cubiertos · {table.waiterName?.split(" ")[0]}</p> : null}
                    {table.openedAt && (table.status === "ocupada" || table.status === "cuenta") ? (
                      <p className="text-xs text-muted">{minutesBetween(table.openedAt)} min en mesa</p>
                    ) : null}
                    {order ? <p className="mt-2 text-sm font-medium">{money(balance(order))}</p> : null}
                    {unsent ? <p className="text-xs text-sunset">Falta enviar {unsent}</p> : null}
                    {reservation ? <p className="mt-2 text-xs">{reservation.name} · {reservation.party}</p> : null}
                    <div className="mt-3">
                      {table.status === "libre" || table.status === "reservada" ? (
                        canTakeOrder(user.role) ? (
                          <button
                            type="button"
                            className="text-sm text-lake"
                            onClick={() => {
                              setOpening(table);
                              setGuests(reservation?.party ?? Math.min(2, table.seats));
                            }}
                          >
                            Abrir mesa
                          </button>
                        ) : (
                          <span className="text-xs text-muted">{table.status === "reservada" ? "La sienta el salón" : "La abre el salón"}</span>
                        )
                      ) : null}
                      {order ? (
                        <Link href={`/salon/${table.id}`} className="text-sm text-lake">
                          Ver comanda
                        </Link>
                      ) : null}
                      {table.status === "sucia" && (canTakeOrder(user.role) || user.role === "CAJA") ? (
                        <button
                          type="button"
                          className="text-sm text-lake"
                          onClick={() => dispatch({ type: "clean", role: user.role, actor: user.name, tableId: table.id })}
                        >
                          Mesa lista
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {opening ? (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
          <form
            className="card w-full max-w-sm p-5"
            onSubmit={(event) => {
              event.preventDefault();
              dispatch({ type: "open-table", role: user.role, actor: user.name, tableId: opening.id, guests });
              const id = opening.id;
              setOpening(null);
              router.push(`/salon/${id}`);
            }}
          >
            <h2 className="font-display text-2xl">Abrir {opening.name}</h2>
            <p className="mt-1 text-sm text-muted">Hasta {opening.seats} cubiertos cómodos. En temporada se estira.</p>
            <label className="mt-4 block text-sm">
              Cubiertos
              <input className="field mt-1" type="number" min={1} max={20} value={guests} onChange={(event) => setGuests(Number(event.target.value))} />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded-xl px-3 py-2 text-sm" onClick={() => setOpening(null)}>Cancelar</button>
              <button type="submit" className="rounded-xl bg-lake px-3 py-2 text-sm text-white">Abrir y cargar</button>
            </div>
          </form>
        </div>
      ) : null}
    </Screen>
  );
}
