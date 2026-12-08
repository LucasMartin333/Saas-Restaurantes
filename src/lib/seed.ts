import { balance, totalDue } from "@/lib/billing";
import type {
  Channel,
  ItemStatus,
  MenuItem,
  Order,
  OrderItem,
  PayMethod,
  Reservation,
  RestaurantState,
  Sector,
  Table,
} from "@/lib/types";

export const MENU: MenuItem[] = [
  { id: "empanada", name: "Empanada de carne", category: "Para picar", price: 2200, station: "horno", available: true, detail: "Horneada, carne cortada a cuchillo" },
  { id: "provoleta", name: "Provoleta", category: "Para picar", price: 9800, station: "parrilla", available: true, detail: "Con orégano y un hilo de aceite" },
  { id: "tabla", name: "Tabla de la costanera", category: "Para picar", price: 16500, station: "fria", available: true, detail: "Fiambres, quesos y olivas para compartir" },
  { id: "ojo", name: "Ojo de bife", category: "Parrilla", price: 28500, station: "parrilla", available: true, detail: "400 g, precio final" },
  { id: "chorizo", name: "Bife de chorizo", category: "Parrilla", price: 26900, station: "parrilla", available: true, detail: "350 g" },
  { id: "entrana", name: "Entraña", category: "Parrilla", price: 24500, station: "parrilla", available: true, detail: "A la plancha, jugosa" },
  { id: "parrillada", name: "Parrillada para dos", category: "Parrilla", price: 46000, station: "parrilla", available: true, detail: "Achuras, vacío y chorizo" },
  { id: "milanesa", name: "Milanesa napolitana", category: "Cocina", price: 18900, station: "horno", available: true, detail: "Con papas si la pedís aparte" },
  { id: "trucha", name: "Trucha del lago", category: "Del lago", price: 22500, station: "horno", available: true, detail: "Al horno, limón y hierbas" },
  { id: "pejerrey", name: "Pejerrey crocante", category: "Del lago", price: 17500, station: "fria", available: true, detail: "Entero, frito al momento" },
  { id: "ravioles", name: "Ravioles de calabaza", category: "Cocina", price: 16800, station: "horno", available: true, detail: "Manteca y salvia" },
  { id: "papas", name: "Papas rústicas", category: "Guarniciones", price: 6200, station: "fria", available: true, detail: "Para compartir" },
  { id: "ensalada", name: "Ensalada de estación", category: "Guarniciones", price: 5800, station: "fria", available: true, detail: "Hoja verde, tomate y cebolla" },
  { id: "flan", name: "Flan casero", category: "Postres", price: 6500, station: "postres", available: true, detail: "Con dulce de leche" },
  { id: "panqueque", name: "Panqueque de manzana", category: "Postres", price: 7200, station: "postres", available: true, detail: "Tibio" },
  { id: "cerveza", name: "Cerveza artesanal", category: "Bebidas", price: 5500, station: "barra", available: true, detail: "Pinta de la casa" },
  { id: "fernet", name: "Fernet con Coca", category: "Bebidas", price: 6800, station: "barra", available: true, detail: "Vaso grande" },
  { id: "malbec", name: "Copa de malbec", category: "Bebidas", price: 7500, station: "barra", available: true, detail: "Copa" },
  { id: "limonada", name: "Limonada", category: "Bebidas", price: 4200, station: "barra", available: true, detail: "Jarra individual" },
  { id: "agua", name: "Agua mineral", category: "Bebidas", price: 2800, station: "barra", available: true, detail: "Con o sin gas" },
  { id: "cafe", name: "Café", category: "Cafetería", price: 3200, station: "barra", available: true, detail: "Espresso o cortado" },
  { id: "gaseosa", name: "Gaseosa", category: "Bebidas", price: 3400, station: "barra", available: true, detail: "Línea cola o lima" },
];

const LAYOUT: Pick<Table, "id" | "name" | "seats" | "sector">[] = [
  { id: "t1", name: "T1", seats: 2, sector: "terraza" },
  { id: "t2", name: "T2", seats: 4, sector: "terraza" },
  { id: "t3", name: "T3", seats: 4, sector: "terraza" },
  { id: "t4", name: "T4", seats: 6, sector: "terraza" },
  { id: "t5", name: "T5", seats: 2, sector: "terraza" },
  { id: "t6", name: "T6", seats: 8, sector: "terraza" },
  { id: "s1", name: "S1", seats: 4, sector: "salon" },
  { id: "s2", name: "S2", seats: 4, sector: "salon" },
  { id: "s3", name: "S3", seats: 2, sector: "salon" },
  { id: "s4", name: "S4", seats: 6, sector: "salon" },
  { id: "s5", name: "S5", seats: 4, sector: "salon" },
  { id: "s6", name: "S6", seats: 4, sector: "salon" },
  { id: "b1", name: "B1", seats: 2, sector: "barra" },
  { id: "b2", name: "B2", seats: 2, sector: "barra" },
  { id: "b3", name: "B3", seats: 2, sector: "barra" },
  { id: "b4", name: "B4", seats: 2, sector: "barra" },
];

function menuOf(id: string) {
  const item = MENU.find((entry) => entry.id === id);
  if (!item) throw new Error(`Plato desconocido: ${id}`);
  return item;
}

export function buildSeed(now = Date.now()): RestaurantState {
  const iso = (minutes: number) => new Date(now + minutes * 60_000).toISOString();

  const line = (
    id: string,
    menuId: string,
    qty: number,
    status: ItemStatus,
    sentMinutes?: number,
    notes = "",
  ): OrderItem => {
    const menu = menuOf(menuId);
    return {
      id,
      menuId,
      name: menu.name,
      price: menu.price,
      qty,
      notes,
      status,
      station: menu.station,
      sentAt: sentMinutes === undefined ? undefined : iso(sentMinutes),
      readyAt: status === "listo" || status === "entregado" ? iso((sentMinutes ?? -15) + 7) : undefined,
    };
  };

  const done = (id: string, menuId: string, qty: number, notes = "") =>
    line(id, menuId, qty, "entregado", undefined, notes);

  const close = (input: {
    id: string;
    table: string;
    sector: Sector;
    open: number;
    closeAt: number;
    waiter: string;
    guests: number;
    method: PayMethod;
    tip?: number;
    items: OrderItem[];
  }): Order => {
    const order: Order = {
      id: input.id,
      type: "mesa",
      tableLabel: input.table,
      sector: input.sector,
      status: "cerrada",
      items: input.items,
      openedAt: iso(input.open),
      closedAt: iso(input.closeAt),
      waiterName: input.waiter,
      guests: input.guests,
      payments: [],
      discount: 0,
      tip: input.tip ?? 0,
      channel: "salon",
    };
    order.payments = [
      { id: `${input.id}-pago`, method: input.method, amount: totalDue(order), at: iso(input.closeAt) },
    ];
    return order;
  };

  const tables: Table[] = LAYOUT.map((table) => ({ ...table, status: "libre" }));
  const occupy = (
    id: string,
    status: Table["status"],
    waiterName: string,
    guests: number,
    openedAt: number,
  ) => {
    const table = tables.find((item) => item.id === id);
    if (!table) return;
    table.status = status;
    table.waiterName = waiterName;
    table.guests = guests;
    table.openedAt = iso(openedAt);
  };

  occupy("t2", "ocupada", "Lucía Ferreyra", 4, -42);
  occupy("t4", "cuenta", "Lucía Ferreyra", 5, -78);
  occupy("s1", "ocupada", "Lucía Ferreyra", 2, -28);
  occupy("s3", "ocupada", "Lucía Ferreyra", 3, -6);
  occupy("b2", "ocupada", "Lucía Ferreyra", 2, -22);
  occupy("s5", "sucia", "Lucía Ferreyra", 4, -50);
  const reserved = tables.find((table) => table.id === "t6");
  if (reserved) reserved.status = "reservada";

  const openOrders: Order[] = [
    {
      id: "ord-t2",
      type: "mesa",
      tableId: "t2",
      tableLabel: "T2",
      sector: "terraza",
      status: "abierta",
      openedAt: iso(-42),
      waiterName: "Lucía Ferreyra",
      guests: 4,
      discount: 0,
      tip: 0,
      channel: "salon",
      payments: [],
      items: [
        line("t2-pro", "provoleta", 1, "entregado", -35),
        line("t2-ojo", "ojo", 2, "en_cocina", -8, "Uno jugoso y uno a punto"),
        line("t2-papas", "papas", 1, "en_cocina", -8),
        line("t2-malbec", "malbec", 2, "entregado", -30),
      ],
    },
    {
      id: "ord-t4",
      type: "mesa",
      tableId: "t4",
      tableLabel: "T4",
      sector: "terraza",
      status: "cuenta",
      openedAt: iso(-78),
      waiterName: "Lucía Ferreyra",
      guests: 5,
      discount: 0,
      tip: 0,
      channel: "salon",
      payments: [],
      items: [
        line("t4-parr", "parrillada", 1, "entregado", -60),
        line("t4-ensa", "ensalada", 1, "entregado", -60),
        line("t4-agua", "agua", 2, "entregado", -70),
        line("t4-flan", "flan", 2, "entregado", -20),
      ],
    },
    {
      id: "ord-s1",
      type: "mesa",
      tableId: "s1",
      tableLabel: "S1",
      sector: "salon",
      status: "abierta",
      openedAt: iso(-28),
      waiterName: "Lucía Ferreyra",
      guests: 2,
      discount: 0,
      tip: 0,
      channel: "salon",
      payments: [],
      items: [
        line("s1-tru", "trucha", 2, "en_cocina", -18, "Sin sal en una"),
        line("s1-cer", "cerveza", 2, "entregado", -24),
      ],
    },
    {
      id: "ord-s3",
      type: "mesa",
      tableId: "s3",
      tableLabel: "S3",
      sector: "salon",
      status: "abierta",
      openedAt: iso(-6),
      waiterName: "Lucía Ferreyra",
      guests: 3,
      discount: 0,
      tip: 0,
      channel: "salon",
      payments: [],
      items: [line("s3-mila", "milanesa", 2, "borrador", undefined, "Una sin jamón")],
    },
    {
      id: "ord-b2",
      type: "mesa",
      tableId: "b2",
      tableLabel: "B2",
      sector: "barra",
      status: "abierta",
      openedAt: iso(-22),
      waiterName: "Lucía Ferreyra",
      guests: 2,
      discount: 0,
      tip: 0,
      channel: "salon",
      payments: [],
      items: [
        line("b2-fer", "fernet", 2, "entregado", -18),
        line("b2-papas", "papas", 1, "listo", -12),
      ],
    },
  ];

  const takeaway: Order[] = [
    {
      id: "ord-ya",
      type: "llevar",
      tableLabel: "Nahuel",
      status: "abierta",
      openedAt: iso(-11),
      waiterName: "Paula Quiroga",
      guests: 1,
      discount: 0,
      tip: 0,
      channel: "pedidosya",
      customerName: "Nahuel",
      payments: [],
      items: [line("ya-mila", "milanesa", 1, "en_cocina", -9), line("ya-gase", "gaseosa", 1, "listo", -9)],
    },
    {
      id: "ord-cafe",
      type: "llevar",
      tableLabel: "Cecilia",
      status: "abierta",
      openedAt: iso(-15),
      waiterName: "Paula Quiroga",
      guests: 1,
      discount: 0,
      tip: 0,
      channel: "mostrador",
      customerName: "Cecilia",
      payments: [{ id: "ord-cafe-pago", method: "qr", amount: 3200, at: iso(-15) }],
      items: [line("ce-cafe", "cafe", 1, "listo", -14)],
    },
  ];

  const closed: Order[] = [
    close({
      id: "c1", table: "T1", sector: "terraza", open: -320, closeAt: -280, waiter: "Lucía Ferreyra", guests: 2, method: "efectivo", tip: 2000,
      items: [done("c1a", "milanesa", 1), done("c1b", "papas", 1), done("c1c", "gaseosa", 2)],
    }),
    close({
      id: "c2", table: "T3", sector: "terraza", open: -300, closeAt: -250, waiter: "Lucía Ferreyra", guests: 4, method: "credito", tip: 8000,
      items: [done("c2a", "parrillada", 1), done("c2b", "ensalada", 1), done("c2c", "agua", 2), done("c2d", "malbec", 2)],
    }),
    close({
      id: "c3", table: "S2", sector: "salon", open: -270, closeAt: -220, waiter: "Martín Leiva", guests: 3, method: "debito",
      items: [done("c3a", "trucha", 1), done("c3b", "ojo", 1), done("c3c", "papas", 1), done("c3d", "cerveza", 3)],
    }),
    close({
      id: "c4", table: "S4", sector: "salon", open: -250, closeAt: -200, waiter: "Martín Leiva", guests: 2, method: "qr",
      items: [done("c4a", "ravioles", 2), done("c4b", "agua", 1), done("c4c", "flan", 1)],
    }),
    close({
      id: "c5", table: "T5", sector: "terraza", open: -140, closeAt: -90, waiter: "Lucía Ferreyra", guests: 2, method: "efectivo", tip: 4000,
      items: [done("c5a", "entrana", 1), done("c5b", "provoleta", 1), done("c5c", "fernet", 1), done("c5d", "cerveza", 1)],
    }),
    close({
      id: "c6", table: "S6", sector: "salon", open: -120, closeAt: -60, waiter: "Lucía Ferreyra", guests: 5, method: "credito", tip: 10000,
      items: [done("c6a", "chorizo", 2), done("c6b", "milanesa", 1), done("c6c", "papas", 2), done("c6d", "ensalada", 1), done("c6e", "limonada", 2)],
    }),
    close({
      id: "c7", table: "B1", sector: "barra", open: -100, closeAt: -70, waiter: "Paula Quiroga", guests: 2, method: "qr",
      items: [done("c7a", "empanada", 6), done("c7b", "cerveza", 2)],
    }),
    close({
      id: "c8", table: "T3", sector: "terraza", open: -190, closeAt: -150, waiter: "Martín Leiva", guests: 2, method: "transferencia",
      items: [done("c8a", "pejerrey", 2), done("c8b", "limonada", 2), done("c8c", "panqueque", 1)],
    }),
  ];

  const reservations: Reservation[] = [
    {
      id: "res-gomez",
      name: "Familia Gómez",
      phone: "3541 555-014",
      party: 6,
      at: iso(25),
      sector: "terraza",
      tableId: "t6",
      status: "confirmada",
      notes: "Cumpleaños. Traen torta.",
    },
    {
      id: "res-hotel",
      name: "Hotel Costa Azul",
      phone: "3541 555-221",
      party: 4,
      at: iso(55),
      sector: "salon",
      status: "confirmada",
      notes: "Turistas. Pidieron mesa tranquila.",
    },
    {
      id: "res-espera",
      name: "Dos de paso",
      phone: "Sin teléfono",
      party: 2,
      at: iso(0),
      sector: "barra",
      status: "espera",
      notes: "Walk-in de la costanera. Esperan en la puerta.",
    },
  ];

  const orders = [...openOrders, ...takeaway, ...closed];
  for (const order of orders) {
    if (balance(order) < 0) order.payments = [];
  }

  return {
    version: 1,
    tables,
    menu: MENU.map((item) => ({ ...item })),
    orders,
    reservations,
    stock: [
      { id: "carbon", name: "Carbón de quebracho", unit: "kg", onHand: 8, min: 10 },
      { id: "provo", name: "Provoleta", unit: "u", onHand: 6, min: 12 },
      { id: "limon", name: "Limón", unit: "u", onHand: 14, min: 20 },
      { id: "fernet", name: "Fernet", unit: "botellas", onHand: 2, min: 4 },
      { id: "ddl", name: "Dulce de leche", unit: "kg", onHand: 4, min: 2 },
    ],
    cash: {
      openedAt: iso(-150),
      openingFloat: 80000,
      movements: [
        { id: "mov-hielo", kind: "egreso", concept: "Hielo", amount: 6000, at: iso(-40) },
        { id: "mov-limon", kind: "egreso", concept: "Limones del kiosco", amount: 4500, at: iso(-30) },
      ],
    },
    audit: [
      { id: "a1", at: iso(-8), actor: "Lucía Ferreyra", action: "Comanda", detail: "T2 mandó a la parrilla dos ojos de bife." },
      { id: "a2", at: iso(-18), actor: "Lucía Ferreyra", action: "Comanda", detail: "S1 mandó dos truchas. Una va demorada." },
      { id: "a3", at: iso(-5), actor: "Lucía Ferreyra", action: "Cuenta", detail: "T4 pidió la cuenta en la terraza." },
    ],
  };
}

export function channelLabel(channel: Channel) {
  if (channel === "pedidosya") return "PedidosYa";
  if (channel === "mostrador") return "Mostrador";
  return "Salón";
}
