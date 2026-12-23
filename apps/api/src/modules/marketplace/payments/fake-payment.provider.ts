import { randomUUID } from 'node:crypto';
import {
  CheckoutRequest,
  CheckoutSession,
  PaymentProvider,
  PaymentUpdate,
  ProviderPaymentStatus,
} from './payment-provider';

const VALID: ProviderPaymentStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'REFUNDED'];

/**
 * Pasarela falsa para desarrollo y pruebas: no cobra nada.
 * Simula el pago enviando al webhook: { "orderId": "...", "status": "APPROVED" }
 */
export class FakePaymentProvider implements PaymentProvider {
  readonly name = 'fake';

  async createCheckout({ orderId }: CheckoutRequest): Promise<CheckoutSession> {
    const providerRef = `fake_${randomUUID()}`;
    return { providerRef, checkoutUrl: `http://localhost:3000/fake-checkout/${orderId}` };
  }

  async parseWebhook(_headers: unknown, body: unknown): Promise<PaymentUpdate | null> {
    const { orderId, status } = (body ?? {}) as { orderId?: string; status?: string };
    if (!orderId || !VALID.includes(status as ProviderPaymentStatus)) return null;
    return { orderId, providerRef: `fake_${orderId}`, status: status as ProviderPaymentStatus };
  }

  /** No hay dinero que devolver: siempre se confirma. */
  async refund(_providerRef: string): Promise<void> {}
}
