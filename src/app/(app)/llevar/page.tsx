"use client";

import { useState } from "react";
import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { balance, isOpenOrder } from "@/lib/billing";
import { money } from "@/lib/format";
import { canCharge, canTakeOrder } from "@/lib/permissions";
import { channelLabel } from "@/lib/seed";
import { useRestaurant } from "@/lib/store";
import type { Channel } from "@/lib/types";

export default function TakeawayPage() {
  const user = useUser();
  const { ready, state, dispatch } = useRestaurant();
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<Channel>("mostrador");
  const [selected, setSelected] = useState("");
  const [category, setCategory] = useState("Parrilla");
  const [notice, setNotice] = useState("");

  if (!ready || !state) return <LoadingCopy />;

  const orders = state.orders.filter((order) => order.type === "llevar" && order.status !== "cancelada");
  const current = orders.find((order) => order.id === selected) ?? orders.find(isOpenOrder);
  const canCreate = canTakeOrder(user.role) || canCharge(user.role);
  const canAdd = Boolean(current && isOpenOrder(current) && canCreate);
  const categories = [...new Set(state.menu.map((item) => item.category))];
  const menuItems = state.menu.filter((item) => item.available && item.category === category);

  return (
    <Screen title="Para llevar" subtitle="Mostrador y PedidosYa, que en la ciudad es el canal que más se mezcla con el salón los fines de semana.">
      {canCreate ? (
        <form
          className="card mb-4 flex flex-wrap gap-2 p-3"
          onSubmit={(event) => {
            event.preventDefault();
            dispatch({ type: "takeaway", role: user.role, actor: user.name, name, channel });
            setName("");
            setSelected("");
            setNotice("Pedido abierto. Elegí los platos y enviálos a cocina.");
          }}
        >
          <input className="field max-w-xs" placeholder="Nombre de quien retira" value={name} onChange={(event) => setName(event.target.value)} required />
          <select className="field w-auto" value={channel} onChange={(event) => setChannel(event.target.value as Channel)}>
            <option value="mostrador">Mostrador</option>
            <option value="pedidosya">PedidosYa</option>
          </select>
          <button className="rounded-xl bg-lake px-4 text-sm text-white" type="submit">Nuevo pedido</button>
        </form>
      ) : (
        <p className="mb-4 text-sm text-muted">Los pedidos nuevos los abre el salón o la caja. Acá ves el pase de retiro.</p>
      )}
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-2">
          {orders.map((order) => (
            <button key={order.id} type="button" className={`card w-full px-3 py-3 text-left ${current?.id === order.id ? "border-lake" : ""}`} onClick={() => { setSelected(order.id); setNotice(""); }}>
              <span className="flex justify-between text-sm font-medium">
                <span>{order.customerName}</span>
                <span>{order.status === "cerrada" ? "Entregado" : money(balance(order))}</span>
              </span>
              <span className="text-xs text-muted">{channelLabel(order.channel)} · {order.items.filter((item) => item.status === "en_cocina").length} en cocina</span>
            </button>
          ))}
        </div>
        {current ? (
          <section className="card p-4">
            <h2 className="font-display text-2xl">{current.customerName}</h2>
            <p className="text-xs text-muted">{channelLabel(current.channel)} · {current.status === "cerrada" ? "Ya se retiró" : "Abierto"}</p>
            {canAdd ? (
              <div className="mt-3">
                <div className="flex gap-2 overflow-x-auto">
                  {categories.map((item) => (
                    <button key={item} type="button" className={`shrink-0 rounded-full px-3 py-1 text-xs ${category === item ? "bg-lake text-white" : "bg-sand"}`} onClick={() => setCategory(item)}>
                      {item}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {menuItems.map((item) => (
                    <button key={item.id} type="button" className="rounded-full bg-paper px-3 py-1 text-xs" onClick={() => dispatch({ type: "add-item", role: user.role, actor: user.name, orderId: current.id, menuId: item.id, notes: "" })}>
                      {item.name}
                    </button>
                  ))}
                  {menuItems.length === 0 ? <p className="text-xs text-muted">Nada disponible en esta parte de la carta.</p> : null}
                </div>
              </div>
            ) : null}
            <ul className="mt-4 space-y-2 text-sm">
              {current.items.length === 0 ? <li className="text-muted">Todavía no tiene platos.</li> : null}
              {current.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span>{item.qty} × {item.name}</span>
                  <span className="text-muted">{item.status === "en_cocina" ? "en cocina" : item.status === "listo" ? "listo" : item.status === "borrador" ? "sin enviar" : item.status === "entregado" ? "entregado" : "anulado"}</span>
                </li>
              ))}
            </ul>
            {isOpenOrder(current) ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {canAdd && current.items.some((item) => item.status === "borrador") ? (
                  <button type="button" className="rounded-xl bg-sunset px-3 py-2 text-sm text-white" onClick={() => { dispatch({ type: "send", role: user.role, actor: user.name, orderId: current.id }); setNotice("Enviado al pase."); }}>Enviar a cocina</button>
                ) : null}
                {current.items.some((item) => item.status === "listo") ? (
                  <button type="button" className="rounded-xl border border-line px-3 py-2 text-sm" onClick={() => { dispatch({ type: "handoff", role: user.role, actor: user.name, orderId: current.id }); setNotice("Se entregó lo que estaba listo."); }}>Entregar lo listo</button>
                ) : null}
              </div>
            ) : null}
            {notice ? <p className="mt-3 text-sm text-lake">{notice}</p> : null}
            <p className="mt-3 text-xs text-muted">Si todavía no está pago, el pedido queda abierto hasta que pase por caja.</p>
          </section>
        ) : (
          <p className="text-sm text-muted">Elegí un pedido para verlo.</p>
        )}
      </div>
    </Screen>
  );
}
