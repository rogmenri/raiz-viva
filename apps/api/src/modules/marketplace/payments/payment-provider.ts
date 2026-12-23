export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export type ProviderPaymentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED';

export interface CheckoutRequest {
  orderId: string;
  title: string;
  totalCents: number;
  currency: string;
  buyerEmail: string;
}

export interface CheckoutSession {
  providerRef: string;
  checkoutUrl: string;
}

export interface PaymentUpdate {
  orderId: string;
  providerRef: string;
  status: ProviderPaymentStatus;
}

/**
 * Contrato que cumple cada pasarela de pago (Mercado Pago, Stripe, etc.).
 * Cambiar de proveedor = escribir otra clase con esta forma.
 */
export interface PaymentProvider {
  readonly name: string;
  createCheckout(request: CheckoutRequest): Promise<CheckoutSession>;
  /** Interpreta el aviso (webhook) del proveedor. `null` si no aplica. */
  parseWebhook(headers: Record<string, string | string[] | undefined>, body: unknown): Promise<PaymentUpdate | null>;
  /**
   * Reembolsa el total del pago. Lanza un error si el proveedor no lo confirma.
   * Puede repetirse: un pago ya reembolsado cuenta como éxito.
   */
  refund(providerRef: string): Promise<void>;
}
