import type {
  CareTaskType,
  HealthStatus,
  InterventionType,
  ListingStatus,
  OrderStatus,
} from '../api/types';

/** Fecha local de hoy en formato YYYY-MM-DD. */
export function todayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Suma días a una fecha YYYY-MM-DD. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return todayISO(new Date(y, m - 1, d + days));
}

/** Lunes de la semana de una fecha YYYY-MM-DD. */
export function startOfWeek(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay(); // 0 = domingo
  return addDays(iso, day === 0 ? -6 : 1 - day);
}

const parseISODate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** "jue 3 dic" */
export const shortDate = (iso: string) =>
  parseISODate(iso)
    .toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '')
    .replace(',', '')
    .replace(/ de /g, ' ');

/** "27 nov 2026" */
export const longDate = (iso: string) =>
  new Date(iso)
    .toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace(/\./g, '')
    .replace(/ de /g, ' ');

/** "mar 2024" */
export const monthYear = (iso: string) =>
  parseISODate(iso)
    .toLocaleDateString('es-MX', { month: 'short', year: 'numeric' })
    .replace(/\./g, '')
    .replace(/ de /g, ' ');

/** "Lun", "Mar"… */
export const weekdayShort = (iso: string) => {
  const name = parseISODate(iso).toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '');
  return name.charAt(0).toUpperCase() + name.slice(1, 3);
};

export const dayOfMonth = (iso: string) => parseISODate(iso).getDate();

/** 150000 → "$1,500.00" */
export const money = (cents: number, currency = 'MXN') =>
  (cents / 100).toLocaleString('es-MX', { style: 'currency', currency });

export const percent = (value: number | null | undefined) =>
  value == null ? '—' : `${Math.round(value * 100)}%`;

export const HEALTH_LABEL: Record<HealthStatus, string> = {
  HEALTHY: 'Sano',
  ATTENTION: 'Atención',
  CHECK: 'Revisar',
};

export const TASK_LABEL: Record<CareTaskType, string> = {
  WATERING: 'Regar',
  FERTILIZING: 'Abonar',
  PRUNING: 'Podar',
  PINCHING: 'Pinzar',
  WIRING: 'Alambrar',
  WIRE_CHECK: 'Revisar alambre',
  REPOTTING: 'Trasplantar',
  DEFOLIATION: 'Defoliar',
  ROTATION: 'Girar maceta',
  TREATMENT: 'Aplicar tratamiento',
};

export const INTERVENTION_LABEL: Record<InterventionType, string> = {
  WATERING: 'Riego',
  FERTILIZING: 'Abonado',
  PRUNING: 'Poda',
  WIRING: 'Alambrado',
  REPOTTING: 'Trasplante',
  DEFOLIATION: 'Defoliado',
  TREATMENT: 'Tratamiento',
  DIAGNOSIS: 'Diagnóstico',
  OTHER: 'Otro',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Esperando pago',
  PAID: 'Pagado, por enviar',
  SHIPPED: 'En camino',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Reembolsado',
};

export const LISTING_STATUS_LABEL: Record<ListingStatus, string> = {
  DRAFT: 'Borrador',
  ACTIVE: 'Publicado',
  RESERVED: 'Apartado',
  SOLD: 'Vendido',
  CANCELLED: 'Cancelado',
};

/** Nombre legible de una etiqueta del modelo de diagnóstico. */
export const diagnosisLabel = (label: string | null, pestName?: string | null) => {
  if (!label) return 'Sin resultado';
  if (label === 'sano') return 'Sin problemas detectados';
  const name = pestName ?? label.replace(/-/g, ' ');
  return `Posible ${name}`;
};
