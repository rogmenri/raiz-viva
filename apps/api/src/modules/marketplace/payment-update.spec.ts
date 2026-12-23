import { decidePaymentAction } from './payment-update';

const pago = (status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED', providerRef = 'p1') => ({
  status,
  providerRef,
});

describe('decidePaymentAction', () => {
  it('sigue el flujo normal si el pedido no está cancelado', () => {
    expect(decidePaymentAction('PENDING_PAYMENT', pago('PENDING'), pago('APPROVED'))).toBe('APPLY');
    expect(decidePaymentAction('PENDING_PAYMENT', pago('PENDING'), pago('REJECTED'))).toBe('APPLY');
    expect(decidePaymentAction('PAID', pago('APPROVED'), pago('REFUNDED'))).toBe('APPLY');
  });

  it('una aprobación repetida de un pedido pagado no intenta recuperarlo', () => {
    expect(decidePaymentAction('PAID', pago('APPROVED'), pago('APPROVED'))).toBe('APPLY');
  });

  it('intenta recuperar la compra si la aprobación llega tras cancelar', () => {
    expect(decidePaymentAction('CANCELLED', pago('REJECTED'), pago('APPROVED'))).toBe('RECOVER');
    expect(decidePaymentAction('CANCELLED', pago('REJECTED'), pago('APPROVED', 'p2'))).toBe('RECOVER');
  });

  it('con un reembolso pendiente solo reintenta el reembolso', () => {
    expect(decidePaymentAction('CANCELLED', pago('APPROVED'), pago('APPROVED'))).toBe('REFUND');
    expect(decidePaymentAction('CANCELLED', pago('APPROVED'), pago('REFUNDED'))).toBe('CONFIRM_REFUND');
    expect(decidePaymentAction('CANCELLED', pago('APPROVED'), pago('PENDING'))).toBe('IGNORE');
    expect(decidePaymentAction('CANCELLED', pago('APPROVED'), pago('REJECTED', 'p2'))).toBe('IGNORE');
  });

  it('un reembolso es final para el mismo pago', () => {
    for (const status of ['PENDING', 'APPROVED', 'REJECTED', 'REFUNDED'] as const) {
      expect(decidePaymentAction('CANCELLED', pago('REFUNDED'), pago(status))).toBe('IGNORE');
    }
  });

  it('evalúa de nuevo un cobro distinto aunque el anterior se haya reembolsado', () => {
    expect(decidePaymentAction('CANCELLED', pago('REFUNDED'), pago('APPROVED', 'p2'))).toBe('RECOVER');
  });
});
