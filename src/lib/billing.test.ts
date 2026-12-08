import { describe, expect, it } from "vitest";
import { balance, foodDue, totalDue } from "@/lib/billing";
import { reducer } from "@/lib/reducer";
import { buildSeed } from "@/lib/seed";
import type { Order } from "@/lib/types";

function sample(overrides: Partial<Order> = {}): Order {
  return {
    id: "o",
    type: "mesa",
    tableLabel: "T1",
    status: "abierta",
    items: [
      { id: "i", menuId: "ojo", name: "Ojo", price: 1000, qty: 2, notes: "", status: "entregado", station: "parrilla" },
      { id: "x", menuId: "agua", name: "Agua", price: 500, qty: 1, notes: "", status: "cancelado", station: "barra" },
    ],
    openedAt: new Date().toISOString(),
    waiterName: "Lucía",
    guests: 2,
    payments: [],
    discount: 100,
    tip: 200,
    channel: "salon",
    ...overrides,
  };
}

describe("cuentas", () => {
  it("no suma anulados y separa la propina", () => {
    const order = sample();
    expect(foodDue(order)).toBe(1900);
    expect(totalDue(order)).toBe(2100);
    expect(balance(order)).toBe(2100);
  });

  it("la muestra cierra las cuentas ya cobradas y deja T4 abierta", () => {
    const state = buildSeed(1_700_000_000_000);
    const closed = state.orders.filter((order) => order.status === "cerrada");
    expect(closed.length).toBeGreaterThan(0);
    for (const order of closed) expect(balance(order)).toBe(0);
    const terraza = state.orders.find((order) => order.id === "ord-t4");
    expect(terraza?.status).toBe("cuenta");
    expect(balance(terraza!)).toBeGreaterThan(0);
  });

  it("el mozo manda la comanda y la caja la cobra", () => {
    const seeded = buildSeed(1_700_000_000_000);
    const sent = reducer(seeded, { type: "send", role: "MOZO", actor: "Lucía Ferreyra", orderId: "ord-s3" });
    const item = sent.orders.find((order) => order.id === "ord-s3")?.items[0];
    expect(item?.status).toBe("en_cocina");

    const blocked = reducer(sent, {
      type: "pay",
      role: "MOZO",
      actor: "Lucía Ferreyra",
      orderId: "ord-t4",
      method: "qr",
      amount: 999999,
    });
    expect(blocked.orders.find((order) => order.id === "ord-t4")?.status).toBe("cuenta");

    const due = balance(sent.orders.find((order) => order.id === "ord-t4")!);
    const paid = reducer(sent, {
      type: "pay",
      role: "CAJA",
      actor: "Paula Quiroga",
      orderId: "ord-t4",
      method: "qr",
      amount: due,
    });
    const closed = paid.orders.find((order) => order.id === "ord-t4");
    expect(closed?.status).toBe("cerrada");
    expect(paid.tables.find((table) => table.id === "t4")?.status).toBe("sucia");
  });
});
