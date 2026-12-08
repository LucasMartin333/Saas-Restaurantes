"use client";

import Link from "next/link";
import { LoadingCopy, Screen } from "@/components/screen";
import { useUser } from "@/components/user-context";
import { balance, foodDue, isOpenOrder } from "@/lib/billing";
import { clock, fromNow, longDate, minutesBetween, money, SECTOR_LABEL } from "@/lib/format";
import { canRunKitchen, canSeeMoney, isRouteAllowed } from "@/lib/permissions";
import { channelLabel } from "@/lib/seed";
import { useRestaurant } from "@/lib/store";
import { useNow } from "@/lib/use-now";
import { VENUE } from "@/lib/venue";

export default function HomePage() {
  const user = useUser();
  const { ready, state } = useRestaurant();
  const now = useNow();

  if (!ready || !state) return <LoadingCopy />;

  const open = state.orders.filter(isOpenOrder);
  const closed = state.orders.filter((order) => order.status === "cerrada");
  const sales = closed.reduce((sum, order) => sum + foodDue(order), 0);
  const tips = closed.reduce((sum, order) => sum + order.tip, 0);
  const covers = closed.reduce((sum, order) => sum + order.guests, 0) + open.reduce((sum, order) => sum + order.guests, 0);
  const average = closed.length ? sales / closed.length : 0;
  const cooking = state.orders.flatMap((order) => order.items.filter((item) => item.status === "en_cocina"));
  const readyItems = open.flatMap((order) =>
    order.items
      .filter((item) => item.status === "listo")
      .map((item) => ({ ...item, label: order.tableLabel, type: order.type, tableId: order.tableId })),
  );
  const toCollect = open.filter((order) => balance(order) > 0);
  const lowStock = state.stock.filter((item) => item.onHand <= item.min);
  const upcoming = state.reservations
    .filter((item) => item.status === "confirmada" || item.status === "espera")
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  const showMoney = canSeeMoney(user.role);

  return (
    <Screen
      title={user.role === "COCINA" ? "Pase de hoy" : "Turno en curso"}
      subtitle={`${VENUE.name} · ${longDate()}. Los cambios quedan en este navegador para mostrarlos en la visita.`}
    >
      {user.role === "DUENO" ? <VisitScript /> : null}

      {showMoney ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Venta del servicio" value={money(sales)} detail={`${closed.length} cuentas cerradas`} />
          <Kpi label="Ticket promedio" value={money(average)} detail="Sin propina" />
          <Kpi label="Cubiertos" value={String(covers)} detail="Cerrados y mesas abiertas" />
          <Kpi label="Propinas" value={money(tips)} detail="Aparte de la venta" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <Kpi label="Mesas abiertas" value={String(state.tables.filter((table) => table.status === "ocupada" || table.status === "cuenta").length)} detail="Salón, terraza y barra" />
          <Kpi label="En cocina" value={String(cooking.length)} detail="Ítems esperando el pase" />
          <Kpi label="Para retirar" value={String(readyItems.length)} detail="Listos en la ventana" />
        </div>
      )}

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-4">
          {readyItems.length ? (
            <section className="card p-4">
              <h2 className="font-medium">Listos para entregar</h2>
              <ul className="mt-3 space-y-2">
                {readyItems.map((item) => {
                  const href = item.type === "llevar"
                    ? "/llevar"
                    : item.tableId && isRouteAllowed("/salon", user.role)
                      ? `/salon/${item.tableId}`
                      : canRunKitchen(user.role)
                        ? "/cocina"
                        : null;
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-foam px-3 py-2 text-sm">
                      <span>{item.label} · {item.qty} {item.name}</span>
                      {href ? <Link href={href} className="text-lake">Ver</Link> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Cocina ahora</h2>
              {canRunKitchen(user.role) ? <Link href="/cocina" className="text-sm text-lake">Abrir pase</Link> : null}
            </div>
            <ul className="mt-3 space-y-2">
              {cooking.length === 0 ? <li className="text-sm text-muted">No hay nada en el fuego.</li> : null}
              {cooking
                .sort((a, b) => new Date(a.sentAt ?? 0).getTime() - new Date(b.sentAt ?? 0).getTime())
                .map((item) => {
                  const order = state.orders.find((entry) => entry.items.some((line) => line.id === item.id));
                  const waited = now && item.sentAt ? minutesBetween(item.sentAt, now) : 0;
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                      <span>{order?.tableLabel} · {item.qty} {item.name}</span>
                      <span className={waited >= 15 ? "text-danger" : "text-muted"}>{waited} min</span>
                    </li>
                  );
                })}
            </ul>
          </section>

          {showMoney ? (
            <section className="card p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-medium">Por cobrar</h2>
                <Link href="/caja" className="text-sm text-lake">Ir a caja</Link>
              </div>
              <ul className="mt-3 divide-y divide-line">
                {toCollect.length === 0 ? <li className="py-2 text-sm text-muted">No hay saldos abiertos.</li> : null}
                {toCollect.map((order) => (
                  <li key={order.id} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      {order.tableLabel}
                      <span className="text-muted"> · {order.type === "llevar" ? channelLabel(order.channel) : order.waiterName}</span>
                    </span>
                    <span className="font-medium">{money(balance(order))}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="space-y-4">
          <section className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Reservas y espera</h2>
              {isRouteAllowed("/reservas", user.role) ? <Link href="/reservas" className="text-sm text-lake">Ver libro</Link> : null}
            </div>
            <ul className="mt-3 space-y-3">
              {upcoming.map((reservation) => (
                <li key={reservation.id}>
                  <p className="text-sm font-medium">{reservation.name}</p>
                  <p className="text-xs text-muted">
                    {reservation.party} personas · {SECTOR_LABEL[reservation.sector]} · {reservation.status === "espera" ? "en puerta" : now ? fromNow(reservation.at, now) : "…"} · {clock(reservation.at)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-4">
            <h2 className="font-medium">Se está por cortar</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {lowStock.map((item) => (
                <li key={item.id} className="flex justify-between">
                  <span>{item.name}</span>
                  <span className="text-warn">{item.onHand} {item.unit}</span>
                </li>
              ))}
            </ul>
          </section>
          {showMoney ? (
            <p className="text-xs text-muted">El mediodía y la noche conviven en la muestra para que el tablero no arranque vacío.</p>
          ) : null}
        </div>
      </div>
    </Screen>
  );
}

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="card px-4 py-4">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="font-display mt-2 text-3xl tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </article>
  );
}

function VisitScript() {
  const steps = [
    ["Salón", "La terraza está servida y T4 ya pidió la cuenta.", "/salon"],
    ["Comanda", "Sumá un café en una mesa y mandalo a cocina.", "/salon/t2"],
    ["Cocina", "Abrila en otra ventana: el pase se actualiza solo.", "/cocina"],
            ["Caja", "Cobrá T4 con QR o mostrá el vuelto en efectivo.", "/caja"],
    ["Reportes", "Cubiertos, ticket y qué salió en el turno.", "/reportes"],
    ["Equipo", "Das de alta un Gmail y esa persona entra con su clave.", "/equipo"],
  ];
  return (
    <section className="card mb-5 p-4">
      <h2 className="font-medium">Guión corto para la visita</h2>
      <ol className="mt-3 grid gap-2 md:grid-cols-2">
        {steps.map(([title, text, href], index) => (
          <li key={title}>
            <Link href={href} className="block rounded-xl bg-sand px-3 py-2 hover:bg-foam">
              <span className="text-xs text-lake">{index + 1}. {title}</span>
              <span className="mt-0.5 block text-sm">{text}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-muted">Si el salón ya no coincide con este recorrido, usá Restaurar muestra. Los accesos que diste de alta siguen entrando.</p>
    </section>
  );
}
