"use client";

import { useMemo, useState } from "react";
import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { balance, expectedCash, foodDue, isOpenOrder, subtotal, totalDue } from "@/lib/billing";
import { METHOD_LABEL, money } from "@/lib/format";
import { canCharge } from "@/lib/permissions";
import { channelLabel } from "@/lib/seed";
import { useRestaurant } from "@/lib/store";
import type { PayMethod } from "@/lib/types";

const METHODS: PayMethod[] = ["qr", "debito", "credito", "efectivo", "transferencia"];

export default function CashPage() {
  const user = useUser();
  const { ready, state, dispatch } = useRestaurant();
  const [tab, setTab] = useState<"cuentas" | "arqueo">("cuentas");
  const [selected, setSelected] = useState<string>("");
  const [method, setMethod] = useState<PayMethod>("qr");
  const [amount, setAmount] = useState("");
  const [party, setParty] = useState<{ id: string; count: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [concept, setConcept] = useState("");
  const [movement, setMovement] = useState("");
  const [counted, setCounted] = useState("");

  const open = useMemo(() => state?.orders.filter((order) => isOpenOrder(order) && balance(order) > 0) ?? [], [state]);
  const current = open.find((order) => order.id === selected) ?? open[0];

  if (!ready || !state) return <LoadingCopy />;
  const allowed = canCharge(user.role);
  const people = party?.id === current?.id ? party.count : current?.guests ?? 1;
  const due = current ? balance(current) : 0;
  const typed = Number(amount || due);
  const applied = Math.min(Math.round(typed) || 0, due);
  const change = method === "efectivo" && typed > due ? typed - due : 0;
  const expected = expectedCash(state.cash, state.orders);
  const share = current && people > 0 ? Math.ceil(due / people) : 0;

  function charge() {
    if (!current || !allowed) return;
    const value = Math.round(Number(amount || due));
    if (!Number.isFinite(value) || value <= 0) {
      setNotice("Ingresá un monto.");
      return;
    }
    if (method !== "efectivo" && value > due) {
      setNotice("En tarjeta, QR o transferencia el monto no puede pasar el saldo.");
      return;
    }
    dispatch({ type: "pay", role: user.role, actor: user.name, orderId: current.id, method, amount: value });
    setNotice(change > 0 ? `Cobrado. Vuelto ${money(change)}.` : "Cobro registrado. La demo no emite comprobante fiscal.");
    setAmount("");
  }

  return (
    <Screen title="Caja" subtitle="Cuentas abiertas, propina y arqueo del turno. En el producto del local, este cobro puede disparar la factura.">
      <div className="mb-4 flex gap-2">
        {(["cuentas", "arqueo"] as const).map((item) => (
          <button key={item} type="button" className={`rounded-full px-3 py-1.5 text-sm ${tab === item ? "bg-lake text-white" : "bg-paper"}`} onClick={() => setTab(item)}>
            {item === "cuentas" ? "Cuentas" : "Arqueo"}
          </button>
        ))}
      </div>

      {tab === "cuentas" ? (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <div className="space-y-2">
            {open.length === 0 ? <p className="card p-4 text-sm text-muted">No hay saldos abiertos.</p> : null}
            {open.map((order) => (
              <button key={order.id} type="button" className={`card w-full px-3 py-3 text-left ${current?.id === order.id ? "border-lake" : ""}`} onClick={() => { setSelected(order.id); setParty({ id: order.id, count: order.guests }); setNotice(""); setAmount(""); }}>
                <span className="flex items-center justify-between text-sm">
                  <span className="font-medium">{order.tableLabel}</span>
                  <span>{money(balance(order))}</span>
                </span>
                <span className="mt-1 block text-xs text-muted">{order.type === "llevar" ? channelLabel(order.channel) : `${order.guests} cubiertos`} · {order.status === "cuenta" ? "pidió la cuenta" : "abierta"}</span>
              </button>
            ))}
          </div>
          {current ? (
            <section className="card p-5">
              <h2 className="font-display text-3xl">{current.tableLabel}</h2>
              <ul className="mt-4 space-y-1 text-sm">
                {current.items.filter((item) => item.status !== "cancelado").map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>{item.qty} × {item.name}</span>
                    <span>{money(item.price * item.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm">Descuento
                  <input className="field mt-1" inputMode="numeric" defaultValue={current.discount} key={`d-${current.id}-${current.discount}`} onBlur={(event) => dispatch({ type: "discount", role: user.role, orderId: current.id, discount: Number(event.target.value) })} disabled={!allowed} />
                </label>
                <label className="text-sm">Propina
                  <input className="field mt-1" inputMode="numeric" defaultValue={current.tip} key={`t-${current.id}-${current.tip}`} onBlur={(event) => dispatch({ type: "tip", role: user.role, orderId: current.id, tip: Number(event.target.value) })} disabled={!allowed} />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[0, 0.1, 0.15].map((percent) => (
                  <button key={percent} type="button" className="rounded-full bg-sand px-3 py-1 text-xs" disabled={!allowed} onClick={() => dispatch({ type: "tip", role: user.role, orderId: current.id, tip: Math.round(foodDue(current) * percent) })}>
                    {percent === 0 ? "Sin propina" : `${percent * 100}%`}
                  </button>
                ))}
              </div>
              <dl className="mt-4 space-y-1 text-sm">
                <div className="flex justify-between"><dt>Comida</dt><dd>{money(subtotal(current))}</dd></div>
                <div className="flex justify-between"><dt>A cobrar</dt><dd className="font-medium">{money(totalDue(current))}</dd></div>
                <div className="flex justify-between"><dt>Saldo</dt><dd>{money(due)}</dd></div>
              </dl>
              <div className="mt-4 flex items-end gap-3">
                <label className="text-sm">Dividir en
                  <input className="field mt-1 w-24" type="number" min={1} max={20} value={people} onChange={(event) => current && setParty({ id: current.id, count: Number(event.target.value) })} />
                </label>
                <button type="button" className="mb-1 text-sm text-lake" onClick={() => setAmount(String(share))}>{money(share)} por persona</button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {METHODS.map((item) => (
                  <button key={item} type="button" className={`rounded-full px-3 py-1.5 text-sm ${method === item ? "bg-lake text-white" : "bg-sand"}`} onClick={() => setMethod(item)}>
                    {METHOD_LABEL[item]}
                  </button>
                ))}
              </div>
              <label className="mt-4 block text-sm">Monto
                <input className="field mt-1" inputMode="numeric" placeholder={String(due)} value={amount} onChange={(event) => setAmount(event.target.value)} />
              </label>
              {change > 0 ? <p className="mt-2 text-sm">Vuelto {money(change)}</p> : null}
              {notice ? <p className="mt-2 text-sm text-lake">{notice}</p> : null}
              <button type="button" disabled={!allowed} className="mt-4 rounded-xl bg-ink px-4 py-3 text-sm text-sand disabled:opacity-50" onClick={charge}>
                Cobrar {money(applied)}
              </button>
            </section>
          ) : null}
        </div>
      ) : (
        <section className="card max-w-xl p-5">
          <h2 className="font-medium">Caja del turno</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Fondo inicial</dt><dd>{money(state.cash.openingFloat)}</dd></div>
            <div className="flex justify-between"><dt>Efectivo esperado</dt><dd className="font-medium">{money(expected)}</dd></div>
            {state.cash.closedAt ? <div className="flex justify-between"><dt>Contado</dt><dd>{money(state.cash.counted ?? 0)}</dd></div> : null}
            {state.cash.closedAt ? <div className="flex justify-between"><dt>Diferencia</dt><dd>{money((state.cash.counted ?? 0) - expected)}</dd></div> : null}
          </dl>
          <ul className="mt-4 space-y-1 text-sm text-muted">
            {state.cash.movements.map((item) => (
              <li key={item.id}>{item.kind === "egreso" ? "Sale" : "Entra"} · {item.concept} · {money(item.amount)}</li>
            ))}
          </ul>
          {allowed ? (
            <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_140px_auto]" onSubmit={(event) => {
              event.preventDefault();
              dispatch({ type: "cash", role: user.role, actor: user.name, kind: "egreso", concept, amount: Number(movement) });
              setConcept("");
              setMovement("");
            }}>
              <input className="field" placeholder="Egreso, por ejemplo hielo" value={concept} onChange={(event) => setConcept(event.target.value)} />
              <input className="field" inputMode="numeric" placeholder="Monto" value={movement} onChange={(event) => setMovement(event.target.value)} />
              <button className="rounded-xl border border-line px-3 text-sm" type="submit">Anotar</button>
            </form>
          ) : null}
          {!state.cash.closedAt && allowed ? (
            <form className="mt-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); dispatch({ type: "close-cash", role: user.role, actor: user.name, counted: Number(counted) }); }}>
              <input className="field" inputMode="numeric" placeholder="Efectivo contado" value={counted} onChange={(event) => setCounted(event.target.value)} />
              <button className="rounded-xl bg-lake px-4 text-sm text-white" type="submit">Cerrar caja</button>
            </form>
          ) : null}
          {state.cash.closedAt && (user.role === "DUENO" || user.role === "ENCARGADO") ? (
            <button type="button" className="mt-4 text-sm text-lake" onClick={() => dispatch({ type: "reopen-cash", role: user.role, actor: user.name })}>Reabrir caja</button>
          ) : null}
        </section>
      )}
    </Screen>
  );
}
