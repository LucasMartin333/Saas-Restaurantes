import { balance, isOpenOrder, subtotal } from "@/lib/billing";
import { canCharge, canEditMenu, canRunKitchen, canTakeOrder } from "@/lib/permissions";
import { buildSeed } from "@/lib/seed";
import type {
  AuditEvent,
  CashMovement,
  Channel,
  ItemStatus,
  Order,
  OrderItem,
  PayMethod,
  Reservation,
  RestaurantState,
  Role,
  Table,
} from "@/lib/types";

export type Action =
  | { type: "hydrate"; state: RestaurantState }
  | { type: "reset"; now: number }
  | { type: "open-table"; role: Role; actor: string; tableId: string; guests: number }
  | { type: "add-item"; role: Role; actor: string; orderId: string; menuId: string; notes: string }
  | { type: "set-qty"; role: Role; orderId: string; itemId: string; qty: number }
  | { type: "send"; role: Role; actor: string; orderId: string }
  | { type: "ready"; role: Role; actor: string; orderId: string; itemId?: string }
  | { type: "deliver"; role: Role; actor: string; orderId: string; itemId: string }
  | { type: "void-item"; role: Role; actor: string; orderId: string; itemId: string }
  | { type: "bill"; role: Role; actor: string; orderId: string }
  | { type: "reopen"; role: Role; actor: string; orderId: string }
  | { type: "discount"; role: Role; orderId: string; discount: number }
  | { type: "tip"; role: Role; orderId: string; tip: number }
  | { type: "pay"; role: Role; actor: string; orderId: string; method: PayMethod; amount: number }
  | { type: "clean"; role: Role; actor: string; tableId: string }
  | { type: "toggle-menu"; role: Role; actor: string; menuId: string }
  | { type: "stock"; role: Role; actor: string; stockId: string; delta: number }
  | { type: "reserve"; role: Role; actor: string; name: string; phone: string; party: number; at: string; sector: Reservation["sector"]; notes: string }
  | { type: "seat"; role: Role; actor: string; reservationId: string; tableId: string }
  | { type: "cancel-reservation"; role: Role; actor: string; reservationId: string }
  | { type: "takeaway"; role: Role; actor: string; name: string; channel: Channel }
  | { type: "handoff"; role: Role; actor: string; orderId: string }
  | { type: "cash"; role: Role; actor: string; kind: CashMovement["kind"]; concept: string; amount: number }
  | { type: "close-cash"; role: Role; actor: string; counted: number }
  | { type: "reopen-cash"; role: Role; actor: string };

function nid() {
  return crypto.randomUUID();
}

function note(state: RestaurantState, actor: string, action: string, detail: string): AuditEvent[] {
  return [{ id: nid(), at: new Date().toISOString(), actor, action, detail }, ...state.audit].slice(0, 40);
}

function patchOrder(state: RestaurantState, orderId: string, map: (order: Order) => Order): RestaurantState {
  return { ...state, orders: state.orders.map((order) => (order.id === orderId ? map(order) : order)) };
}

function patchTable(state: RestaurantState, tableId: string | undefined, map: (table: Table) => Table): RestaurantState {
  if (!tableId) return state;
  return { ...state, tables: state.tables.map((table) => (table.id === tableId ? map(table) : table)) };
}

function openOrder(state: RestaurantState, orderId: string) {
  return state.orders.find((order) => order.id === orderId && isOpenOrder(order));
}

function canEditOrder(role: Role, order: Order) {
  if (canTakeOrder(role)) return true;
  return order.type === "llevar" && canCharge(role);
}

function withStatus(item: OrderItem, status: ItemStatus, extra: Partial<OrderItem> = {}): OrderItem {
  return { ...item, status, ...extra };
}

export function reducer(state: RestaurantState, action: Action): RestaurantState {
  switch (action.type) {
    case "hydrate":
      return action.state.version === 1 ? action.state : state;
    case "reset":
      return buildSeed(action.now);
    case "open-table": {
      if (!canTakeOrder(action.role)) return state;
      const table = state.tables.find((item) => item.id === action.tableId);
      if (!table || (table.status !== "libre" && table.status !== "reservada")) return state;
      const guests = Math.min(20, Math.max(1, Math.round(action.guests) || 1));
      const order: Order = {
        id: nid(),
        type: "mesa",
        tableId: table.id,
        tableLabel: table.name,
        sector: table.sector,
        status: "abierta",
        items: [],
        openedAt: new Date().toISOString(),
        waiterName: action.actor,
        guests,
        payments: [],
        discount: 0,
        tip: 0,
        channel: "salon",
      };
      const reservations = state.reservations.map((reservation) =>
        reservation.tableId === table.id && (reservation.status === "confirmada" || reservation.status === "espera")
          ? { ...reservation, status: "sentada" as const }
          : reservation,
      );
      return {
        ...state,
        orders: [order, ...state.orders],
        reservations,
        tables: state.tables.map((item) =>
          item.id === table.id
            ? { ...item, status: "ocupada", guests, waiterName: action.actor, openedAt: order.openedAt }
            : item,
        ),
        audit: note(state, action.actor, "Mesa", `${table.name} se abrió para ${guests} cubiertos.`),
      };
    }
    case "add-item": {
      const order = openOrder(state, action.orderId);
      if (!order || !canEditOrder(action.role, order)) return state;
      const menu = state.menu.find((item) => item.id === action.menuId);
      if (!menu || !menu.available || order.status === "cuenta") return state;
      const notes = action.notes.trim().slice(0, 140);
      const existing = order.items.find(
        (item) => item.menuId === menu.id && item.status === "borrador" && item.notes === notes,
      );
      const items = existing
        ? order.items.map((item) => (item.id === existing.id ? { ...item, qty: item.qty + 1 } : item))
        : [
            ...order.items,
            {
              id: nid(),
              menuId: menu.id,
              name: menu.name,
              price: menu.price,
              qty: 1,
              notes,
              status: "borrador" as const,
              station: menu.station,
            },
          ];
      return patchOrder(state, order.id, (current) => ({ ...current, items }));
    }
    case "set-qty": {
      const order = openOrder(state, action.orderId);
      if (!order || !canEditOrder(action.role, order)) return state;
      const qty = Math.round(action.qty);
      return patchOrder(state, action.orderId, (order) => ({
        ...order,
        items:
          qty <= 0
            ? order.items.filter((item) => !(item.id === action.itemId && item.status === "borrador"))
            : order.items.map((item) =>
                item.id === action.itemId && item.status === "borrador" ? { ...item, qty: Math.min(20, qty) } : item,
              ),
      }));
    }
    case "send": {
      const order = openOrder(state, action.orderId);
      if (!order || !canEditOrder(action.role, order)) return state;
      const now = new Date().toISOString();
      let sent = 0;
      let held = 0;
      const items = order.items.map((item) => {
        if (item.status !== "borrador") return item;
        const menu = state.menu.find((entry) => entry.id === item.menuId);
        if (menu && !menu.available) {
          held += 1;
          return item;
        }
        sent += 1;
        return withStatus(item, "en_cocina", { sentAt: now });
      });
      if (!sent) return state;
      const detail = held
        ? `${order.tableLabel}: ${sent} a cocina y ${held} frenados porque están agotados.`
        : `${order.tableLabel} mandó ${sent} ítem${sent === 1 ? "" : "s"} a cocina.`;
      return {
        ...patchOrder(state, order.id, (current) => ({ ...current, items })),
        audit: note(state, action.actor, "Comanda", detail),
      };
    }
    case "ready": {
      if (!canRunKitchen(action.role)) return state;
      const order = state.orders.find((item) => item.id === action.orderId);
      if (!order) return state;
      const now = new Date().toISOString();
      let count = 0;
      const items = order.items.map((item) => {
        const hit = item.status === "en_cocina" && (!action.itemId || item.id === action.itemId);
        if (!hit) return item;
        count += 1;
        return withStatus(item, "listo", { readyAt: now });
      });
      if (!count) return state;
      return {
        ...patchOrder(state, order.id, (current) => ({ ...current, items })),
        audit: note(state, action.actor, "Pase", `${order.tableLabel}: ${count} listo${count === 1 ? "" : "s"} para retirar.`),
      };
    }
    case "deliver": {
      if (!canTakeOrder(action.role) && !canRunKitchen(action.role)) return state;
      return patchOrder(state, action.orderId, (order) => ({
        ...order,
        items: order.items.map((item) =>
          item.id === action.itemId && item.status === "listo" ? withStatus(item, "entregado") : item,
        ),
      }));
    }
    case "void-item": {
      const order = openOrder(state, action.orderId);
      if (!order) return state;
      const item = order.items.find((entry) => entry.id === action.itemId);
      if (!item || item.status === "cancelado" || item.status === "entregado") return state;
      const kitchenVoid = item.status === "en_cocina" || item.status === "listo";
      if (kitchenVoid && !canRunKitchen(action.role)) return state;
      if (!kitchenVoid && !canTakeOrder(action.role)) return state;
      return {
        ...patchOrder(state, order.id, (current) => ({
          ...current,
          items: current.items.map((entry) =>
            entry.id === item.id ? withStatus(entry, "cancelado") : entry,
          ),
        })),
        audit: note(state, action.actor, "Anulación", `${order.tableLabel}: se anuló ${item.name}.`),
      };
    }
    case "bill": {
      if (!canTakeOrder(action.role) && !canCharge(action.role)) return state;
      const order = openOrder(state, action.orderId);
      if (!order || order.items.every((item) => item.status === "cancelado" || item.status === "borrador")) return state;
      const next = patchOrder(state, order.id, (current) => ({ ...current, status: "cuenta" }));
      const withTable = patchTable(next, order.tableId, (table) => ({ ...table, status: "cuenta" }));
      return { ...withTable, audit: note(state, action.actor, "Cuenta", `${order.tableLabel} pidió la cuenta.`) };
    }
    case "reopen": {
      if (!canTakeOrder(action.role) && !canCharge(action.role)) return state;
      const order = state.orders.find((item) => item.id === action.orderId && item.status === "cuenta");
      if (!order) return state;
      const next = patchOrder(state, order.id, (current) => ({ ...current, status: "abierta" }));
      return patchTable(next, order.tableId, (table) => ({ ...table, status: "ocupada" }));
    }
    case "discount": {
      if (!canCharge(action.role)) return state;
      const discount = Math.max(0, Math.round(action.discount) || 0);
      return patchOrder(state, action.orderId, (order) => {
        if (!isOpenOrder(order)) return order;
        return { ...order, discount: Math.min(discount, subtotal(order)) };
      });
    }
    case "tip": {
      if (!canCharge(action.role)) return state;
      const tip = Math.max(0, Math.round(action.tip) || 0);
      return patchOrder(state, action.orderId, (order) => (isOpenOrder(order) ? { ...order, tip } : order));
    }
    case "pay": {
      if (!canCharge(action.role)) return state;
      const order = openOrder(state, action.orderId);
      if (!order) return state;
      const due = balance(order);
      let amount = Math.round(action.amount);
      if (!Number.isFinite(amount) || amount <= 0 || due <= 0) return state;
      if (action.method === "efectivo") amount = Math.min(amount, due);
      else if (amount > due) return state;
      const payments = [...order.payments, { id: nid(), method: action.method, amount, at: new Date().toISOString() }];
      let nextOrder: Order = { ...order, payments };
      let tables = state.tables;
      if (balance(nextOrder) <= 0) {
        nextOrder = { ...nextOrder, status: "cerrada", closedAt: new Date().toISOString() };
        if (order.tableId) {
          tables = tables.map((table) =>
            table.id === order.tableId
              ? { ...table, status: "sucia", guests: undefined, openedAt: undefined, waiterName: undefined }
              : table,
          );
        }
      }
      return {
        ...state,
        tables,
        orders: state.orders.map((item) => (item.id === order.id ? nextOrder : item)),
        audit: note(
          state,
          action.actor,
          "Cobro",
          `${order.tableLabel}: cobro de ${amount} por ${action.method}.`,
        ),
      };
    }
    case "clean": {
      if (!canTakeOrder(action.role) && action.role !== "CAJA") return state;
      const table = state.tables.find((item) => item.id === action.tableId);
      if (!table || table.status !== "sucia") return state;
      const stillOpen = state.orders.some((order) => order.tableId === table.id && isOpenOrder(order));
      if (stillOpen) return state;
      return {
        ...patchTable(state, table.id, (current) => ({
          ...current,
          status: "libre",
          guests: undefined,
          openedAt: undefined,
          waiterName: undefined,
        })),
        audit: note(state, action.actor, "Salón", `${table.name} quedó lista para otro cubierto.`),
      };
    }
    case "toggle-menu": {
      if (!canEditMenu(action.role)) return state;
      const menu = state.menu.find((item) => item.id === action.menuId);
      if (!menu) return state;
      return {
        ...state,
        menu: state.menu.map((item) => (item.id === menu.id ? { ...item, available: !item.available } : item)),
        audit: note(
          state,
          action.actor,
          "Carta",
          `${menu.name} quedó ${menu.available ? "agotado" : "disponible"}.`,
        ),
      };
    }
    case "stock": {
      if (!canEditMenu(action.role) && action.role !== "CAJA") return state;
      return {
        ...state,
        stock: state.stock.map((item) =>
          item.id === action.stockId ? { ...item, onHand: Math.max(0, item.onHand + Math.round(action.delta)) } : item,
        ),
      };
    }
    case "reserve": {
      if (!canTakeOrder(action.role)) return state;
      const name = action.name.trim().slice(0, 60);
      if (name.length < 2) return state;
      const party = Math.min(20, Math.max(1, Math.round(action.party) || 1));
      const reservation: Reservation = {
        id: nid(),
        name,
        phone: action.phone.trim().slice(0, 40) || "Sin teléfono",
        party,
        at: action.at,
        sector: action.sector,
        status: "confirmada",
        notes: action.notes.trim().slice(0, 160),
      };
      return {
        ...state,
        reservations: [reservation, ...state.reservations],
        audit: note(state, action.actor, "Reserva", `${name} para ${party}, ${action.sector}.`),
      };
    }
    case "seat": {
      if (!canTakeOrder(action.role)) return state;
      const reservation = state.reservations.find((item) => item.id === action.reservationId);
      const table = state.tables.find((item) => item.id === action.tableId);
      if (!reservation || !table) return state;
      if (reservation.status !== "confirmada" && reservation.status !== "espera") return state;
      if (table.status !== "libre" && table.status !== "reservada") return state;
      const openedAt = new Date().toISOString();
      const order: Order = {
        id: nid(),
        type: "mesa",
        tableId: table.id,
        tableLabel: table.name,
        sector: table.sector,
        status: "abierta",
        items: [],
        openedAt,
        waiterName: action.actor,
        guests: reservation.party,
        payments: [],
        discount: 0,
        tip: 0,
        channel: "salon",
        customerName: reservation.name,
      };
      return {
        ...state,
        orders: [order, ...state.orders],
        reservations: state.reservations.map((item) =>
          item.id === reservation.id ? { ...item, status: "sentada", tableId: table.id } : item,
        ),
        tables: state.tables.map((item) => {
          if (item.id === table.id) {
            return { ...item, status: "ocupada", guests: reservation.party, waiterName: action.actor, openedAt };
          }
          if (reservation.tableId && item.id === reservation.tableId && item.status === "reservada") {
            return { ...item, status: "libre" };
          }
          return item;
        }),
        audit: note(state, action.actor, "Reserva", `${reservation.name} se sentó en ${table.name}.`),
      };
    }
    case "cancel-reservation": {
      if (!canTakeOrder(action.role)) return state;
      const reservation = state.reservations.find((item) => item.id === action.reservationId);
      if (!reservation || reservation.status === "sentada" || reservation.status === "cancelada") return state;
      const next: RestaurantState = {
        ...state,
        reservations: state.reservations.map((item) =>
          item.id === reservation.id ? { ...item, status: "cancelada" } : item,
        ),
        audit: note(state, action.actor, "Reserva", `${reservation.name} canceló.`),
      };
      if (!reservation.tableId) return next;
      return patchTable(next, reservation.tableId, (table) =>
        table.status === "reservada" ? { ...table, status: "libre" } : table,
      );
    }
    case "takeaway": {
      if (!canTakeOrder(action.role) && !canCharge(action.role)) return state;
      const name = action.name.trim().slice(0, 60);
      if (name.length < 2) return state;
      const order: Order = {
        id: nid(),
        type: "llevar",
        tableLabel: name,
        status: "abierta",
        items: [],
        openedAt: new Date().toISOString(),
        waiterName: action.actor,
        guests: 1,
        payments: [],
        discount: 0,
        tip: 0,
        channel: action.channel,
        customerName: name,
      };
      return {
        ...state,
        orders: [order, ...state.orders],
        audit: note(state, action.actor, "Para llevar", `${name} por ${action.channel}.`),
      };
    }
    case "handoff": {
      if (!canTakeOrder(action.role) && !canCharge(action.role) && !canRunKitchen(action.role)) return state;
      const order = state.orders.find((item) => item.id === action.orderId && item.type === "llevar");
      if (!order || order.status === "cerrada") return state;
      const items = order.items.map((item) => (item.status === "listo" ? withStatus(item, "entregado") : item));
      const next = { ...order, items };
      const pendingKitchen = items.some((item) => item.status === "borrador" || item.status === "en_cocina");
      const closed = !pendingKitchen && balance(next) <= 0 && items.some((item) => item.status === "entregado");
      return {
        ...patchOrder(state, order.id, () =>
          closed ? { ...next, status: "cerrada", closedAt: new Date().toISOString() } : next,
        ),
        audit: note(state, action.actor, "Entrega", closed ? `${order.tableLabel} retiró el pedido.` : `${order.tableLabel}: se marcó lo listo.`),
      };
    }
    case "cash": {
      if (!canCharge(action.role)) return state;
      const amount = Math.round(action.amount);
      const concept = action.concept.trim().slice(0, 80);
      if (!concept || !Number.isFinite(amount) || amount <= 0) return state;
      return {
        ...state,
        cash: {
          ...state.cash,
          closedAt: undefined,
          counted: undefined,
          movements: [
            ...state.cash.movements,
            { id: nid(), kind: action.kind, concept, amount, at: new Date().toISOString() },
          ],
        },
        audit: note(state, action.actor, "Caja", `${action.kind}: ${concept}.`),
      };
    }
    case "close-cash": {
      if (!canCharge(action.role)) return state;
      const counted = Math.round(action.counted);
      if (!Number.isFinite(counted) || counted < 0) return state;
      return {
        ...state,
        cash: { ...state.cash, closedAt: new Date().toISOString(), counted },
        audit: note(state, action.actor, "Arqueo", `Caja contada en ${counted}.`),
      };
    }
    case "reopen-cash": {
      if (action.role !== "DUENO" && action.role !== "ENCARGADO") return state;
      return {
        ...state,
        cash: { ...state.cash, closedAt: undefined, counted: undefined },
        audit: note(state, action.actor, "Arqueo", "Se reabrió la caja del turno."),
      };
    }
    default:
      return state;
  }
}
