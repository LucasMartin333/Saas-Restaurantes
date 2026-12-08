"use client";

import { useState } from "react";
import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { clock, fromNow, RESERVATION_LABEL, SECTOR_LABEL } from "@/lib/format";
import { canTakeOrder } from "@/lib/permissions";
import { useRestaurant } from "@/lib/store";
import type { Sector } from "@/lib/types";

export default function ReservationsPage() {
  const user = useUser();
  const { ready, state, dispatch } = useRestaurant();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [party, setParty] = useState(2);
  const [sector, setSector] = useState<Sector>("terraza");
  const [when, setWhen] = useState(() => {
    const date = new Date(Date.now() + 60 * 60_000);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  });
  const [notes, setNotes] = useState("");
  const [seatTable, setSeatTable] = useState<Record<string, string>>({});

  if (!ready || !state) return <LoadingCopy />;
  const canBook = canTakeOrder(user.role);
  const freeTables = state.tables.filter((table) => table.status === "libre" || table.status === "reservada");

  return (
    <Screen title="Reservas" subtitle="En Carlos Paz se mezcla la reserva del hotel con el walk-in de la costanera. El libro tiene que mostrar las dos cosas.">
      {canBook ? (
        <form
          className="card mb-5 grid gap-3 p-4 md:grid-cols-6"
          onSubmit={(event) => {
            event.preventDefault();
            dispatch({
              type: "reserve",
              role: user.role,
              actor: user.name,
              name,
              phone,
              party,
              sector,
              notes,
              at: new Date(when).toISOString(),
            });
            setName("");
            setNotes("");
          }}
        >
          <input className="field md:col-span-2" placeholder="Nombre" value={name} onChange={(event) => setName(event.target.value)} required />
          <input className="field" placeholder="Teléfono" value={phone} onChange={(event) => setPhone(event.target.value)} />
          <input className="field" type="number" min={1} max={20} value={party} onChange={(event) => setParty(Number(event.target.value))} />
          <select className="field" value={sector} onChange={(event) => setSector(event.target.value as Sector)}>
            <option value="terraza">Terraza</option>
            <option value="salon">Salón</option>
            <option value="barra">Barra</option>
          </select>
          <input className="field" type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} required />
          <input className="field md:col-span-4" placeholder="Nota: torta, cochecito, mesa tranquila" value={notes} onChange={(event) => setNotes(event.target.value)} />
          <button className="rounded-xl bg-lake px-3 py-2 text-sm text-white md:col-span-2" type="submit">Anotar reserva</button>
        </form>
      ) : null}
      <div className="grid gap-3">
        {state.reservations.map((reservation) => (
          <article key={reservation.id} className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">{reservation.name}</p>
              <p className="text-sm text-muted">
                {reservation.party} personas · {SECTOR_LABEL[reservation.sector]} · {RESERVATION_LABEL[reservation.status]} · {fromNow(reservation.at)} · {clock(reservation.at)}
              </p>
              <p className="text-xs text-muted">{reservation.phone}{reservation.notes ? ` · ${reservation.notes}` : ""}</p>
            </div>
            {canBook && (reservation.status === "confirmada" || reservation.status === "espera") ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="field w-auto"
                  value={seatTable[reservation.id] ?? reservation.tableId ?? ""}
                  onChange={(event) => setSeatTable((current) => ({ ...current, [reservation.id]: event.target.value }))}
                >
                  <option value="">Mesa</option>
                  {freeTables.map((table) => (
                    <option key={table.id} value={table.id}>{table.name} · {table.seats}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="rounded-xl bg-ink px-3 py-2 text-sm text-sand"
                  onClick={() => {
                    const tableId = seatTable[reservation.id] ?? reservation.tableId;
                    if (!tableId) return;
                    dispatch({ type: "seat", role: user.role, actor: user.name, reservationId: reservation.id, tableId });
                  }}
                >
                  Sentar
                </button>
                <button type="button" className="text-sm text-danger" onClick={() => dispatch({ type: "cancel-reservation", role: user.role, actor: user.name, reservationId: reservation.id })}>
                  Cancelar
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </Screen>
  );
}
