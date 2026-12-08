"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LoadingCopy } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { balance, isOpenOrder, subtotal } from "@/lib/billing";
import { money, STATION_LABEL } from "@/lib/format";
import { canCharge, canRunKitchen, canTakeOrder, canVoidItem } from "@/lib/permissions";
import { useRestaurant } from "@/lib/store";
import type { OrderItem } from "@/lib/types";

const NOTES = ["Jugoso", "A punto", "Cocido", "Sin sal", "Para compartir"];
const ITEM_LABEL: Record<OrderItem["status"], string> = {
  borrador: "Sin enviar",
  en_cocina: "En cocina",
  listo: "Listo",
  entregado: "En la mesa",
  cancelado: "Anulado",
};

export function Comanda({ tableId }: { tableId: string }) {
  const user = useUser();
  const { ready, state, dispatch } = useRestaurant();
  const [category, setCategory] = useState("Parrilla");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");

  const table = state?.tables.find((item) => item.id === tableId);
  const order = state?.orders.find((item) => item.tableId === tableId && isOpenOrder(item));
  const categories = useMemo(() => [...new Set(state?.menu.map((item) => item.category) ?? [])], [state?.menu]);

  if (!ready || !state) return <LoadingCopy />;
  if (!table) return <p className="text-sm">Esa mesa no está en el plano.</p>;

  const take = canTakeOrder(user.role);
  const drafts = order?.items.filter((item) => item.status === "borrador").length ?? 0;

  return (
    <div>
      <Link href="/salon" className="text-sm text-lake">Volver al salón</Link>
      <header className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl">{table.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {table.guests ? `${table.guests} cubiertos · ` : ""}
            {order ? order.waiterName : "Sin comanda"}
          </p>
        </div>
        {order && canCharge(user.role) ? (
          <Link href="/caja" className="rounded-full bg-ink px-4 py-2 text-sm text-sand">Pasar por caja · {money(balance(order))}</Link>
        ) : null}
      </header>

      {!order ? (
        <p className="card mt-6 p-5 text-sm">Esta mesa no tiene una comanda abierta. Abrila desde el salón.</p>
      ) : (
        <div className="mt-5 grid gap-4 lg:grid-cols-[160px_1fr_320px]">
          <div className="flex gap-2 overflow-x-auto lg:flex-col">
            {categories.map((item) => (
              <button key={item} type="button" className={`rounded-full px-3 py-1.5 text-left text-sm lg:rounded-xl ${category === item ? "bg-lake text-white" : "bg-paper"}`} onClick={() => setCategory(item)}>
                {item}
              </button>
            ))}
          </div>
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              {NOTES.map((note) => (
                <button key={note} type="button" className={`rounded-full px-3 py-1 text-xs ${notes === note ? "bg-sunset text-white" : "bg-paper"}`} onClick={() => setNotes((current) => (current === note ? "" : note))}>
                  {note}
                </button>
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {state.menu.filter((item) => item.category === category).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={!take || !item.available || order.status === "cuenta"}
                  className="card px-3 py-3 text-left disabled:opacity-50"
                  onClick={() => {
                    dispatch({ type: "add-item", role: user.role, actor: user.name, orderId: order.id, menuId: item.id, notes });
                    setMessage(item.available ? "" : "Está agotado.");
                  }}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">{item.name}</span>
                    <span className="text-sm">{money(item.price)}</span>
                  </span>
                  <span className="mt-1 block text-xs text-muted">{item.available ? item.detail : "Agotado en esta carta"} · {STATION_LABEL[item.station]}</span>
                </button>
              ))}
            </div>
          </div>
          <aside className="card h-fit p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Comanda</h2>
              <span className="text-xs text-muted">{order.status === "cuenta" ? "Cuenta pedida" : "Abierta"}</span>
            </div>
            <ul className="mt-3 space-y-3">
              {order.items.map((item) => (
                <li key={item.id} className={item.status === "cancelado" ? "text-muted line-through" : ""}>
                  <div className="flex items-start justify-between gap-2 text-sm">
                    <span>{item.qty} × {item.name}</span>
                    <span>{money(item.price * item.qty)}</span>
                  </div>
                  {item.notes ? <p className="text-xs text-sunset">{item.notes}</p> : null}
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span>{ITEM_LABEL[item.status]}</span>
                    {item.status === "borrador" && take ? (
                      <>
                        <button type="button" onClick={() => dispatch({ type: "set-qty", role: user.role, orderId: order.id, itemId: item.id, qty: item.qty - 1 })}>−</button>
                        <button type="button" onClick={() => dispatch({ type: "set-qty", role: user.role, orderId: order.id, itemId: item.id, qty: item.qty + 1 })}>+</button>
                      </>
                    ) : null}
                    {item.status === "listo" && take ? (
                      <button type="button" className="text-lake" onClick={() => dispatch({ type: "deliver", role: user.role, actor: user.name, orderId: order.id, itemId: item.id })}>Entregado</button>
                    ) : null}
                    {canVoidItem(user.role, item.status) ? (
                      <button type="button" className="text-danger" onClick={() => dispatch({ type: "void-item", role: user.role, actor: user.name, orderId: order.id, itemId: item.id })}>Anular</button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            {!canRunKitchen(user.role) && order.items.some((item) => item.status === "en_cocina" || item.status === "listo") ? (
              <p className="mt-3 text-xs text-muted">Lo que ya está en cocina lo anula el pase, no la comanda.</p>
            ) : null}
            <p className="mt-4 flex justify-between text-sm"><span>Subtotal</span><span>{money(subtotal(order))}</span></p>
            <p className="mt-1 flex justify-between text-sm font-medium"><span>Saldo</span><span>{money(balance(order))}</span></p>
            {message ? <p className="mt-2 text-xs text-danger">{message}</p> : null}
            <div className="mt-4 grid gap-2">
              {take && drafts > 0 ? (
                <button type="button" className="rounded-xl bg-sunset px-3 py-2 text-sm text-white" onClick={() => dispatch({ type: "send", role: user.role, actor: user.name, orderId: order.id })}>
                  Enviar {drafts} a cocina
                </button>
              ) : null}
              {order.status === "abierta" && (take || canCharge(user.role)) ? (
                <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm" onClick={() => dispatch({ type: "bill", role: user.role, actor: user.name, orderId: order.id })}>
                  Pedir la cuenta
                </button>
              ) : null}
              {order.status === "cuenta" && take ? (
                <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm" onClick={() => dispatch({ type: "reopen", role: user.role, actor: user.name, orderId: order.id })}>
                  Siguen pidiendo
                </button>
              ) : null}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
