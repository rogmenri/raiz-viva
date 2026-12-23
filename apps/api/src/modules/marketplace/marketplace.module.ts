import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TreesModule } from '../trees/trees.module';
import { UsersModule } from '../users/users.module';
import { ListingsService } from './listings.service';
import { ListingsController, OrdersController } from './marketplace.controller';
import { OrdersService } from './orders.service';
import { FakePaymentProvider } from './payments/fake-payment.provider';
import { MercadoPagoProvider } from './payments/mercadopago.provider';
import { PAYMENT_PROVIDER } from './payments/payment-provider';
import { FakeShippingProvider } from './shipping/fake-shipping.provider';
import { SHIPPING_PROVIDER } from './shipping/shipping-provider';

@Module({
  imports: [TreesModule, UsersModule],
  controllers: [ListingsController, OrdersController],
  providers: [
    ListingsService,
    OrdersService,
    {
      provide: PAYMENT_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        if (config.get('PAYMENT_PROVIDER') === 'mercadopago') {
          return new MercadoPagoProvider(
            config.getOrThrow('MERCADOPAGO_ACCESS_TOKEN'),
            `${config.getOrThrow('PUBLIC_API_URL')}/api/webhooks/payments`,
          );
        }
        if (config.get('NODE_ENV') === 'production') {
          // La pasarela falsa acepta pagos sin cobrar: nunca debe correr en producción.
          throw new Error('PAYMENT_PROVIDER=fake no está permitido en producción');
        }
        return new FakePaymentProvider();
      },
    },
    {
      provide: SHIPPING_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get('SHIPPING_PROVIDER', 'fake');
        if (provider !== 'fake') {
          // Implementa ShippingProvider para tu paquetería (Skydropx, Envia.com…) y regístrala aquí.
          throw new Error(`Proveedor de envíos "${provider}" aún no implementado`);
        }
        return new FakeShippingProvider();
      },
    },
  ],
})
export class MarketplaceModule {}
