export const ROLES = ["DUENO", "ENCARGADO", "MOZO", "COCINA", "CAJA"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  DUENO: "Dueño",
  ENCARGADO: "Encargado",
  MOZO: "Mozo",
  COCINA: "Cocina",
  CAJA: "Caja",
};

export type Sector = "terraza" | "salon" | "barra";
export type TableStatus = "libre" | "ocupada" | "cuenta" | "reservada" | "sucia";
export type Station = "parrilla" | "fria" | "horno" | "barra" | "postres";
export type ItemStatus = "borrador" | "en_cocina" | "listo" | "entregado" | "cancelado";
export type OrderStatus = "abierta" | "cuenta" | "cerrada" | "cancelada";
export type PayMethod = "efectivo" | "debito" | "credito" | "qr" | "transferencia";
export type Channel = "salon" | "mostrador" | "pedidosya";
export type ReservationStatus = "confirmada" | "espera" | "sentada" | "cancelada";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  title: string;
  exp: number;
};

export type PublicStaff = {
  id: string;
  email: string;
  name: string;
  role: Role;
  title: string;
  active: boolean;
  seeded: boolean;
};

export type StoredStaff = PublicStaff & { passwordHash: string; seeded: false };

export type Table = {
  id: string;
  name: string;
  seats: number;
  sector: Sector;
  status: TableStatus;
  waiterName?: string;
  guests?: number;
  openedAt?: string;
};

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  station: Station;
  available: boolean;
  detail: string;
};

export type OrderItem = {
  id: string;
  menuId: string;
  name: string;
  price: number;
  qty: number;
  notes: string;
  status: ItemStatus;
  station: Station;
  sentAt?: string;
  readyAt?: string;
};

export type Payment = {
  id: string;
  method: PayMethod;
  amount: number;
  at: string;
};

export type Order = {
  id: string;
  type: "mesa" | "llevar";
  tableId?: string;
  tableLabel: string;
  sector?: Sector;
  status: OrderStatus;
  items: OrderItem[];
  openedAt: string;
  closedAt?: string;
  waiterName: string;
  guests: number;
  payments: Payment[];
  discount: number;
  tip: number;
  channel: Channel;
  customerName?: string;
};

export type Reservation = {
  id: string;
  name: string;
  phone: string;
  party: number;
  at: string;
  sector: Sector;
  tableId?: string;
  status: ReservationStatus;
  notes: string;
};

export type StockItem = {
  id: string;
  name: string;
  unit: string;
  onHand: number;
  min: number;
};

export type CashMovement = {
  id: string;
  kind: "ingreso" | "egreso";
  concept: string;
  amount: number;
  at: string;
};

export type CashDrawer = {
  openedAt: string;
  openingFloat: number;
  movements: CashMovement[];
  closedAt?: string;
  counted?: number;
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
};

export type RestaurantState = {
  version: 1;
  tables: Table[];
  menu: MenuItem[];
  orders: Order[];
  reservations: Reservation[];
  stock: StockItem[];
  cash: CashDrawer;
  audit: AuditEvent[];
};
