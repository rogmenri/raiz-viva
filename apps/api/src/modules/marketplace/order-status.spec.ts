import { canTransition } from './order-status';

describe('canTransition (pedidos)', () => {
  it('permite el camino feliz: pago → envío → entrega', () => {
    expect(canTransition('PENDING_PAYMENT', 'PAID')).toBe(true);
    expect(canTransition('PAID', 'SHIPPED')).toBe(true);
    expect(canTransition('SHIPPED', 'DELIVERED')).toBe(true);
  });

  it('no permite enviar un pedido sin pagar', () => {
    expect(canTransition('PENDING_PAYMENT', 'SHIPPED')).toBe(false);
  });

  it('no permite cambios después de entregado', () => {
    expect(canTransition('DELIVERED', 'REFUNDED')).toBe(false);
  });

  it('permite cancelar si el pago fue rechazado', () => {
    expect(canTransition('PENDING_PAYMENT', 'CANCELLED')).toBe(true);
  });

  it('un pedido cancelado solo puede recuperarse como pagado', () => {
    expect(canTransition('CANCELLED', 'PAID')).toBe(true);
    expect(canTransition('CANCELLED', 'SHIPPED')).toBe(false);
    expect(canTransition('CANCELLED', 'REFUNDED')).toBe(false);
  });
});
