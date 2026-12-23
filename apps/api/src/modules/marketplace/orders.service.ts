import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, eq, or } from 'drizzle-orm';
import { Database, InjectDb } from '../../database/database.module';
import { addresses, listings, orders, OrderStatus, payments, shipments } from '../../database/schema';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { ListingsService } from './listings.service';
import { CreateOrderDto } from './marketplace.dto';
import { canTransition } from './order-status';
import { PAYMENT_PROVIDER, PaymentProvider, PaymentUpdate } from './payments/payment-provider';
import { SHIPPING_PROVIDER, ShippingProvider } from './shipping/shipping-provider';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectDb() private readonly db: Database,
    private readonly users: UsersService,
    private readonly listingsService: ListingsService,
    private readonly notifications: NotificationsService,
    @Inject(PAYMENT_PROVIDER) private readonly payment: PaymentProvider,
    @Inject(SHIPPING_PROVIDER) private readonly shipping: ShippingProvider,
  ) {}

  /** Compras y ventas del usuario. */
  list(userId: string) {
    return this.db.query.orders.findMany({
      where: or(eq(orders.buyerId, userId), eq(orders.sellerId, userId)),
      with: {
        listing: { columns: { title: true, treeId: true } },
        payment: true,
        shipment: true,
      },
      orderBy: desc(orders.createdAt),
    });
  }

  async get(userId: string, orderId: string) {
    const order = await this.db.query.orders.findFirst({
      where: and(eq(orders.id, orderId), or(eq(orders.buyerId, userId), eq(orders.sellerId, userId))),
      with: { listing: true, shippingAddress: true, payment: true, shipment: true },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    return order;
  }

  /**
   * Compra: aparta la publicación, cotiza el envío y abre el cobro.
   * Devuelve la URL de pago a la que se redirige al comprador.
   */
  async create(buyerId: string, dto: CreateOrderDto) {
    const buyer = await this.users.findById(buyerId);
    const destination = await this.users.getOwnedAddress(buyerId, dto.shippingAddressId);

    const listing = await this.db.query.listings.findFirst({ where: eq(listings.id, dto.listingId) });
    if (!listing || listing.status !== 'ACTIVE') {
      throw new ConflictException('Esta publicación ya no está disponible');
    }
    if (listing.sellerId === buyerId) {
      throw new BadRequestException('No puedes comprar tu propio árbol');
    }

    const origin = await this.defaultAddress(listing.sellerId);
    const quote = await this.shipping.quote(origin, destination);

    const order = await this.db.transaction(async (tx) => {
      // Apartado atómico: solo una compra puede pasar la publicación de ACTIVE a RESERVED.
      const reserved = await tx
        .update(listings)
        .set({ status: 'RESERVED' })
        .where(and(eq(listings.id, listing.id), eq(listings.status, 'ACTIVE')))
        .returning({ id: listings.id });
      if (!reserved.length) throw new ConflictException('Alguien más acaba de apartar este árbol');

      const [created] = await tx
        .insert(orders)
        .values({
          listingId: listing.id,
          buyerId,
          sellerId: listing.sellerId,
          shippingAddressId: destination.id,
          itemCents: listing.priceCents,
          shippingCents: quote.priceCents,
          totalCents: listing.priceCents + quote.priceCents,
          currency: listing.currency,
        })
        .returning();
      return created;
    });

    try {
      const checkout = await this.payment.createCheckout({
        orderId: order.id,
        title: listing.title,
        totalCents: order.totalCents,
        currency: order.currency,
        buyerEmail: buyer.email,
      });
      const [payment] = await this.db
        .insert(payments)
        .values({
          orderId: order.id,
          provider: this.payment.name,
          providerRef: checkout.providerRef,
          checkoutUrl: checkout.checkoutUrl,
          amountCents: order.totalCents,
        })
        .returning();
      return { order, payment, shippingQuote: quote, checkoutUrl: checkout.checkoutUrl };
    } catch (err) {
      // Si no se pudo abrir el cobro, se libera la publicación.
      await this.applyOrderStatus(order.id, 'CANCELLED');
      throw err;
    }
  }

  /** Aviso de la pasarela de pago. */
  async handlePaymentWebhook(headers: Record<string, string | string[] | undefined>, body: unknown) {
    const update = await this.payment.parseWebhook(headers, body);
    if (!update) return { received: true };
    await this.applyPaymentUpdate(update);
    return { received: true };
  }

  /** El vendedor genera la guía y el pedido pasa a "enviado". */
  async ship(sellerId: string, orderId: string) {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: { shippingAddress: true },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.sellerId !== sellerId) throw new ForbiddenException('Solo el vendedor puede enviar');
    if (!canTransition(order.status, 'SHIPPED')) {
      throw new ConflictException('El pedido debe estar pagado para enviarse');
    }
    const origin = await this.defaultAddress(sellerId);
    if (!origin) {
      throw new BadRequestException('Agrega una dirección de envío predeterminada antes de enviar');
    }

    const label = await this.shipping.createLabel(order.id, origin, order.shippingAddress);
    const [shipment] = await this.db
      .insert(shipments)
      .values({ orderId, provider: this.shipping.name, status: 'LABEL_CREATED', ...label })
      .returning();
    await this.applyOrderStatus(orderId, 'SHIPPED');
    await this.notifications.send({
      userId: order.buyerId,
      title: '¡Tu bonsái va en camino!',
      body: `Guía ${label.trackingNumber} con ${label.carrier}.`,
      link: `/orders/${orderId}`,
    });
    return shipment;
  }

  /** Cambio de estado del envío (webhook de paquetería o, en pruebas, manual). */
  async updateShipment(orderId: string, status: 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED') {
    const order = await this.db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: { listing: true },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');

    await this.db.update(shipments).set({ status }).where(eq(shipments.orderId, orderId));

    if (status === 'DELIVERED' && canTransition(order.status, 'DELIVERED')) {
      await this.applyOrderStatus(orderId, 'DELIVERED');
      // El árbol pasa a la colección del comprador con todo su historial de salud.
      await this.listingsService.transferTree(order.listing.treeId, order.buyerId);
      await this.notifications.send({
        userId: order.buyerId,
        title: 'Entregado',
        body: 'Tu nuevo árbol ya está en tu colección, con su bitácora completa.',
        link: `/trees/${order.listing.treeId}`,
      });
    }
    if (status === 'RETURNED' && canTransition(order.status, 'REFUNDED')) {
      await this.applyOrderStatus(orderId, 'REFUNDED');
    }
    return { orderId, shipmentStatus: status };
  }

  private async applyPaymentUpdate({ orderId, providerRef, status }: PaymentUpdate) {
    const order = await this.db.query.orders.findFirst({ where: eq(orders.id, orderId) });
    if (!order) {
      this.logger.warn(`Webhook de pago para un pedido inexistente: ${orderId}`);
      return;
    }
    await this.db
      .update(payments)
      .set({ status, providerRef })
      .where(eq(payments.orderId, orderId));

    if (status === 'APPROVED' && canTransition(order.status, 'PAID')) {
      await this.applyOrderStatus(orderId, 'PAID');
      await this.notifications.send({
        userId: order.sellerId,
        title: '¡Vendiste un árbol!',
        body: 'El pago fue aprobado. Prepara el envío y genera la guía.',
        link: `/orders/${orderId}`,
      });
    } else if (status === 'REJECTED' && canTransition(order.status, 'CANCELLED')) {
      await this.applyOrderStatus(orderId, 'CANCELLED');
    } else if (status === 'REFUNDED' && canTransition(order.status, 'REFUNDED')) {
      await this.applyOrderStatus(orderId, 'REFUNDED');
    }
  }

  /** Actualiza el pedido y mantiene la publicación sincronizada. */
  private async applyOrderStatus(orderId: string, status: OrderStatus) {
    const [order] = await this.db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, orderId))
      .returning();
    const listingStatus =
      status === 'PAID' ? 'SOLD' : status === 'CANCELLED' || status === 'REFUNDED' ? 'ACTIVE' : null;
    if (listingStatus) {
      await this.db
        .update(listings)
        .set({ status: listingStatus })
        .where(eq(listings.id, order.listingId));
    }
  }

  private async defaultAddress(userId: string) {
    return (
      (await this.db.query.addresses.findFirst({
        where: and(eq(addresses.userId, userId), eq(addresses.isDefault, true)),
      })) ?? null
    );
  }
}
