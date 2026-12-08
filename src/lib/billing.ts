import type { CashDrawer, Order, OrderItem, Payment } from "@/lib/types";

export function activeItems(order: Order) {
  return order.items.filter((item) => item.status !== "cancelado");
}

export function lineAmount(item: OrderItem) {
  return item.price * item.qty;
}

export function subtotal(order: Order) {
  return activeItems(order).reduce((sum, item) => sum + lineAmount(item), 0);
}

export function foodDue(order: Order) {
  return Math.max(0, subtotal(order) - order.discount);
}

export function totalDue(order: Order) {
  return foodDue(order) + Math.max(0, order.tip);
}

export function paidAmount(order: Order) {
  return order.payments.reduce((sum, payment) => sum + payment.amount, 0);
}

export function balance(order: Order) {
  return Math.max(0, totalDue(order) - paidAmount(order));
}

export function isOpenOrder(order: Order) {
  return order.status === "abierta" || order.status === "cuenta";
}

export function expectedCash(cash: CashDrawer, orders: Order[]) {
  const opened = new Date(cash.openedAt).getTime();
  const sales = orders
    .flatMap((order) => order.payments)
    .filter((payment) => payment.method === "efectivo" && new Date(payment.at).getTime() >= opened)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const extras = cash.movements.reduce((sum, movement) => {
    return sum + (movement.kind === "ingreso" ? movement.amount : -movement.amount);
  }, 0);
  return cash.openingFloat + sales + extras;
}

export function sumPayments(payments: Payment[], method?: Payment["method"]) {
  return payments
    .filter((payment) => (method ? payment.method === method : true))
    .reduce((sum, payment) => sum + payment.amount, 0);
}
