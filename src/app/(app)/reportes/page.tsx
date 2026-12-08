"use client";

import { LoadingCopy, Screen } from "@/components/screen";
import { activeItems, foodDue } from "@/lib/billing";
import { METHOD_LABEL, money, SECTOR_LABEL } from "@/lib/format";
import { useRestaurant } from "@/lib/store";
import type { PayMethod, Sector } from "@/lib/types";

export default function ReportsPage() {
  const { ready, state } = useRestaurant();
  if (!ready || !state) return <LoadingCopy />;

  const closed = state.orders.filter((order) => order.status === "cerrada");
  const sales = closed.reduce((sum, order) => sum + foodDue(order), 0);
  const tips = closed.reduce((sum, order) => sum + order.tip, 0);
  const covers = closed.reduce((sum, order) => sum + order.guests, 0);
  const dishes = new Map<string, { name: string; qty: number; amount: number }>();
  for (const order of closed) {
    for (const item of activeItems(order)) {
      const current = dishes.get(item.menuId) ?? { name: item.name, qty: 0, amount: 0 };
      current.qty += item.qty;
      current.amount += item.price * item.qty;
      dishes.set(item.menuId, current);
    }
  }
  const top = [...dishes.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);
  const maxQty = top[0]?.qty ?? 1;
  const methods = new Map<PayMethod, number>();
  for (const order of closed) {
    for (const payment of order.payments) {
      methods.set(payment.method, (methods.get(payment.method) ?? 0) + payment.amount);
    }
  }
  const methodTotal = [...methods.values()].reduce((sum, value) => sum + value, 0) || 1;
  const sectors = new Map<Sector, number>();
  for (const order of closed) {
    if (!order.sector) continue;
    sectors.set(order.sector, (sectors.get(order.sector) ?? 0) + order.guests);
  }

  return (
    <Screen title="Reportes del servicio" subtitle="Lo que un dueño mira al cierre: cuánto se vendió, cuántos cubiertos entraron y qué plato sostuvo la noche.">
      <div className="grid gap-3 sm:grid-cols-3">
        <article className="card p-4"><p className="text-xs text-muted uppercase">Venta</p><p className="font-display text-3xl">{money(sales)}</p></article>
        <article className="card p-4"><p className="text-xs text-muted uppercase">Cubiertos cerrados</p><p className="font-display text-3xl">{covers}</p></article>
        <article className="card p-4"><p className="text-xs text-muted uppercase">Propina</p><p className="font-display text-3xl">{money(tips)}</p></article>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="font-medium">Platos que salieron</h2>
          <ul className="mt-4 space-y-3">
            {top.map((dish) => (
              <li key={dish.name}>
                <div className="flex justify-between text-sm"><span>{dish.name}</span><span>{dish.qty} · {money(dish.amount)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-lake" style={{ width: `${(dish.qty / maxQty) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-4">
          <h2 className="font-medium">Cómo pagaron</h2>
          <ul className="mt-4 space-y-3">
            {[...methods.entries()].map(([method, amount]) => (
              <li key={method}>
                <div className="flex justify-between text-sm"><span>{METHOD_LABEL[method]}</span><span>{money(amount)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-sunset" style={{ width: `${(amount / methodTotal) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <h2 className="mt-6 font-medium">Cubiertos por sector</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {[...sectors.entries()].map(([sector, count]) => (
              <li key={sector} className="flex justify-between"><span>{SECTOR_LABEL[sector]}</span><span>{count}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </Screen>
  );
}
