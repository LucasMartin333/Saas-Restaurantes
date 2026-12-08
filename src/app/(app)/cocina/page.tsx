"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { minutesBetween, STATION_LABEL } from "@/lib/format";
import { canRunKitchen } from "@/lib/permissions";
import { useRestaurant } from "@/lib/store";
import { useNow } from "@/lib/use-now";
import type { Station } from "@/lib/types";

const FILTERS: Array<Station | "todo"> = ["todo", "parrilla", "horno", "fria", "barra", "postres"];

function chime() {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = 740;
    gain.gain.value = 0.03;
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.12);
    window.setTimeout(() => void audio.close(), 400);
  } catch {
    /* el navegador puede bloquear el audio hasta que haya un gesto */
  }
}

export default function KitchenPage() {
  const user = useUser();
  const { ready, state, dispatch } = useRestaurant();
  const [station, setStation] = useState<Station | "todo">("todo");
  const now = useNow();
  const previous = useRef(0);
  const canCook = canRunKitchen(user.role);

  const tickets = useMemo(() => {
    return (state?.orders ?? [])
      .map((order) => ({
        order,
        items: order.items.filter((item) => item.status === "en_cocina" && (station === "todo" || item.station === station)),
      }))
      .filter((ticket) => ticket.items.length > 0)
      .sort((a, b) => {
        const aTime = Math.min(...a.items.map((item) => new Date(item.sentAt ?? 0).getTime()));
        const bTime = Math.min(...b.items.map((item) => new Date(item.sentAt ?? 0).getTime()));
        return aTime - bTime;
      });
  }, [state, station]);

  const pending = tickets.reduce((sum, ticket) => sum + ticket.items.length, 0);

  useEffect(() => {
    if (previous.current && pending > previous.current) chime();
    previous.current = pending;
  }, [pending]);

  if (!ready || !state) return <LoadingCopy />;

  return (
    <Screen
      title="Cocina"
      subtitle="El pase no muestra precios ni la recaudación. Muestra qué se pidió, hace cuánto, y en qué puesto."
    >
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {FILTERS.map((item) => (
          <button key={item} type="button" className={`rounded-full px-3 py-1.5 text-sm ${station === item ? "bg-ink text-sand" : "bg-paper"}`} onClick={() => setStation(item)}>
            {item === "todo" ? "Todo el pase" : STATION_LABEL[item]}
          </button>
        ))}
      </div>
      {tickets.length === 0 ? <p className="card p-6 text-sm text-muted">Pase limpio. Cuando el salón envíe una comanda, aparece acá y en las otras ventanas de este navegador.</p> : null}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {tickets.map(({ order, items }) => {
          const oldest = Math.max(...items.map((item) => (now && item.sentAt ? minutesBetween(item.sentAt, now) : 0)));
          const tone = oldest >= 20 ? "border-danger" : oldest >= 12 ? "border-sunset" : "border-line";
          return (
            <article key={order.id} className={`card border-2 p-4 ${tone}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-2xl">{order.tableLabel}</h2>
                  <p className="text-xs text-muted">{order.type === "llevar" ? "Para llevar" : order.waiterName}</p>
                </div>
                <p className={`text-sm font-medium ${oldest >= 15 ? "text-danger" : ""}`}>{oldest} min</p>
              </div>
              <ul className="mt-3 space-y-2">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                    <span>
                      <span className="font-medium">{item.qty} × {item.name}</span>
                      {item.notes ? <span className="mt-0.5 block text-xs text-sunset">{item.notes}</span> : null}
                      <span className="block text-xs text-muted">{STATION_LABEL[item.station]}</span>
                    </span>
                    {canCook ? (
                      <button type="button" className="rounded-full bg-lake px-3 py-1 text-xs text-white" onClick={() => dispatch({ type: "ready", role: user.role, actor: user.name, orderId: order.id, itemId: item.id })}>
                        Listo
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              {canCook ? (
                <button type="button" className="mt-4 text-sm text-lake" onClick={() => dispatch({ type: "ready", role: user.role, actor: user.name, orderId: order.id })}>
                  Marcar todo listo
                </button>
              ) : null}
            </article>
          );
        })}
      </div>
    </Screen>
  );
}
