import { Logger } from '@nestjs/common';
import {
  CheckoutRequest,
  CheckoutSession,
  PaymentProvider,
  PaymentUpdate,
  ProviderPaymentStatus,
} from './payment-provider';

const API = 'https://api.mercadopago.com';

const STATUS_MAP: Record<string, ProviderPaymentStatus> = {
  approved: 'APPROVED',
  authorized: 'PENDING',
  in_process: 'PENDING',
  pending: 'PENDING',
  rejected: 'REJECTED',
  cancelled: 'REJECTED',
  refunded: 'REFUNDED',
  charged_back: 'REFUNDED',
};

/**
 * Cobro con Checkout Pro de Mercado Pago.
 * Docs: https://www.mercadopago.com.mx/developers/es/docs/checkout-pro
 *
 * PENDIENTE antes de producción: validar la firma `x-signature` del webhook
 * con PAYMENT_WEBHOOK_SECRET (ver documentación de notificaciones).
 */
export class MercadoPagoProvider implements PaymentProvider {
  readonly name = 'mercadopago';
  private readonly logger = new Logger(MercadoPagoProvider.name);

  constructor(
    private readonly accessToken: string,
    private readonly notificationUrl: string,
  ) {}

  async createCheckout(req: CheckoutRequest): Promise<CheckoutSession> {
    const res = await this.call('/checkout/preferences', {
      method: 'POST',
      body: JSON.stringify({
        items: [
          {
            title: req.title,
            quantity: 1,
            unit_price: req.totalCents / 100,
            currency_id: req.currency,
          },
        ],
        payer: { email: req.buyerEmail },
        external_reference: req.orderId,
        notification_url: this.notificationUrl,
      }),
    });
    const body = (await res.json()) as { id: string; init_point: string };
    return { providerRef: body.id, checkoutUrl: body.init_point };
  }

  async parseWebhook(_headers: unknown, body: unknown): Promise<PaymentUpdate | null> {
    const { type, data } = (body ?? {}) as { type?: string; data?: { id?: string } };
    if (type !== 'payment' || !data?.id) return null;

    // Se consulta el pago directamente a Mercado Pago en lugar de confiar en el aviso.
    const res = await this.call(`/v1/payments/${encodeURIComponent(data.id)}`, { method: 'GET' });
    const payment = (await res.json()) as { id: number; status: string; external_reference: string };
    const status = STATUS_MAP[payment.status];
    if (!status || !payment.external_reference) {
      this.logger.warn(`Estado de pago desconocido: ${payment.status}`);
      return null;
    }
    return { orderId: payment.external_reference, providerRef: String(payment.id), status };
  }

  async refund(providerRef: string): Promise<void> {
    const path = `/v1/payments/${encodeURIComponent(providerRef)}`;
    let failure: Error;
    try {
      // Sin `amount`, el reembolso es total. La clave evita duplicarlo al reintentar.
      const res = await this.call(`${path}/refunds`, {
        method: 'POST',
        headers: { 'X-Idempotency-Key': `refund-${providerRef}` },
        body: '{}',
      });
      const { status } = (await res.json()) as { status?: string };
      if (status === 'approved') return;
      failure = new Error(`Reembolso de Mercado Pago sin confirmar: ${status}`);
    } catch (err) {
      failure = err as Error;
    }

    // Pudo haberse reembolsado en un intento anterior: manda el estado real del pago.
    const res = await this.call(path, { method: 'GET' });
    const payment = (await res.json()) as { status: string };
    if (payment.status !== 'refunded') throw failure;
  }

  private async call(path: string, init: RequestInit & { headers?: Record<string, string> }) {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        ...init.headers,
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}: ${await res.text()}`);
    return res;
  }
}
