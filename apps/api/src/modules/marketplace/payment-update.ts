import type { OrderStatus, Payment } from '../../database/schema';
import type { PaymentUpdate } from './payments/payment-provider';

/**
 * Qué hacer con un aviso de la pasarela:
 *
 * - APPLY: flujo normal del pedido.
 * - RECOVER: aprobación tardía; recuperar la compra o, si el árbol ya no está disponible, reembolsar.
 * - REFUND: ya se había decidido reembolsar y falta que la pasarela lo confirme.
 * - CONFIRM_REFUND: la pasarela avisa que ese reembolso ya se hizo.
 * - IGNORE: aviso repetido o atrasado.
 */
export type PaymentAction = 'APPLY' | 'RECOVER' | 'REFUND' | 'CONFIRM_REFUND' | 'IGNORE';

/**
 * Un pedido CANCELLED con pago APPROVED tiene un reembolso pendiente: no se intenta
 * recuperar de nuevo, porque la pasarela pudo haber devuelto ya el dinero.
 */
export function decidePaymentAction(
  orderStatus: OrderStatus,
  payment: Pick<Payment, 'status' | 'providerRef'>,
  update: Pick<PaymentUpdate, 'status' | 'providerRef'>,
): PaymentAction {
  if (orderStatus !== 'CANCELLED') return 'APPLY';

  const samePayment = payment.providerRef === update.providerRef;
  if (update.status === 'APPROVED') {
    if (samePayment && payment.status === 'REFUNDED') return 'IGNORE';
    if (samePayment && payment.status === 'APPROVED') return 'REFUND';
    return 'RECOVER';
  }
  if (payment.status === 'APPROVED' && samePayment && update.status === 'REFUNDED') {
    return 'CONFIRM_REFUND';
  }
  return payment.status === 'APPROVED' || payment.status === 'REFUNDED' ? 'IGNORE' : 'APPLY';
}
