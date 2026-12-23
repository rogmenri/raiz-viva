import type { Address } from '../../../database/schema';

export const SHIPPING_PROVIDER = Symbol('SHIPPING_PROVIDER');

export interface ShippingQuote {
  carrier: string;
  priceCents: number;
  estimatedDays: number;
}

export interface ShippingLabel {
  carrier: string;
  trackingNumber: string;
  labelUrl: string;
}

/**
 * Contrato de una paquetería o agregador de envíos (Skydropx, Envia.com…).
 * Los bonsáis son envíos delicados: el proveedor real debe permitir
 * declarar "frágil / planta viva" y caja con medidas.
 */
export interface ShippingProvider {
  readonly name: string;
  quote(origin: Address | null, destination: Address): Promise<ShippingQuote>;
  createLabel(orderId: string, origin: Address, destination: Address): Promise<ShippingLabel>;
}
