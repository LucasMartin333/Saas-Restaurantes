import type { PayMethod, ReservationStatus, Sector, Station, TableStatus } from "@/lib/types";

export function money(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function clock(iso: string) {
  return new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function longDate(date = new Date()) {
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

export function minutesBetween(iso: string, now = Date.now()) {
  return Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
}

export function fromNow(iso: string, now = Date.now()) {
  const min = Math.round((new Date(iso).getTime() - now) / 60000);
  if (min <= 0) return "ahora";
  if (min < 60) return `en ${min} min`;
  const hours = Math.floor(min / 60);
  const rest = min % 60;
  return rest ? `en ${hours} h ${rest} min` : `en ${hours} h`;
}

export const SECTOR_LABEL: Record<Sector, string> = {
  terraza: "Terraza costanera",
  salon: "Salón",
  barra: "Barra",
};

export const STATUS_LABEL: Record<TableStatus, string> = {
  libre: "Libre",
  ocupada: "Ocupada",
  cuenta: "Pidiendo cuenta",
  reservada: "Reservada",
  sucia: "Por limpiar",
};

export const RESERVATION_LABEL: Record<ReservationStatus, string> = {
  confirmada: "Confirmada",
  espera: "En espera",
  sentada: "Sentada",
  cancelada: "Cancelada",
};

export const METHOD_LABEL: Record<PayMethod, string> = {
  efectivo: "Efectivo",
  debito: "Débito",
  credito: "Crédito",
  qr: "QR / Mercado Pago",
  transferencia: "Transferencia",
};

export const STATION_LABEL: Record<Station, string> = {
  parrilla: "Parrilla",
  fria: "Fría",
  horno: "Horno",
  barra: "Barra",
  postres: "Postres",
};
