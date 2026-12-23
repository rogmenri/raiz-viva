import { randomBytes } from 'node:crypto';
import type { Address } from '../../../database/schema';
import { ShippingLabel, ShippingProvider, ShippingQuote } from './shipping-provider';

/** Paquetería falsa para desarrollo: tarifa fija y guía inventada. */
export class FakeShippingProvider implements ShippingProvider {
  readonly name = 'fake';

  async quote(_origin: Address | null, _destination: Address): Promise<ShippingQuote> {
    return { carrier: 'Paquetería de prueba', priceCents: 25_000, estimatedDays: 3 };
  }

  async createLabel(orderId: string): Promise<ShippingLabel> {
    const trackingNumber = `RV${randomBytes(5).toString('hex').toUpperCase()}`;
    return {
      carrier: 'Paquetería de prueba',
      trackingNumber,
      labelUrl: `http://localhost:3000/fake-labels/${orderId}.pdf`,
    };
  }
}
