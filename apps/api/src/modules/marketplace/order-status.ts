import type { OrderStatus } from '../../database/schema';

/**
 * Ciclo de vida de un pedido:
 *
 *   PENDING_PAYMENT ──pago aprobado──▶ PAID ──guía creada──▶ SHIPPED ──entregado──▶ DELIVERED
 *         │                             │                       │
 *         └──pago rechazado──▶ CANCELLED └──reembolso──▶ REFUNDED ◀──devuelto──┘
 */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['SHIPPED', 'REFUNDED'],
  SHIPPED: ['DELIVERED', 'REFUNDED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}
