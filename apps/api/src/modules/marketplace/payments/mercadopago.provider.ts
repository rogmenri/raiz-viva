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

  private async call(path: string, init: RequestInit) {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${this.accessToken}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}: ${await res.text()}`);
    return res;
  }
}
