import {
  BadGatewayException,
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
import { decidePaymentAction } from './payment-update';
import { PAYMENT_PROVIDER, PaymentProvider, PaymentUpdate } from './payments/payment-provider';
import { SHIPPING_PROVIDER, ShippingProvider } from './shipping/shipping-provider';

/** La conexión normal o una transacción abierta. */
type DbClient = Pick<Database, 'update'>;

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

  private async applyPaymentUpdate(update: PaymentUpdate) {
    const { orderId, providerRef, status } = update;
    const { order, result } = await this.db.transaction(async (tx) => {
      // Bloquea el pedido: dos avisos simultáneos del mismo pedido se procesan uno por uno.
      const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update');
      if (!order) return { order: null, result: 'NONE' as const };
      const [payment] = await tx.select().from(payments).where(eq(payments.orderId, orderId));

      const action = decidePaymentAction(
        order.status,
        payment ?? { status: 'PENDING', providerRef: null },
        update,
      );
      if (action === 'IGNORE') return { order, result: 'NONE' as const };
      if (action === 'REFUND') return { order, result: 'REFUND' as const };
      if (action === 'CONFIRM_REFUND') {
        const confirmed = await this.markRefunded(orderId, providerRef, tx);
        return { order, result: confirmed ? ('REFUNDED' as const) : ('NONE' as const) };
      }

      await tx.update(payments).set({ status, providerRef }).where(eq(payments.orderId, orderId));

      if (action === 'RECOVER') {
        // Mismo apartado atómico que en la compra: solo un pedido obtiene la publicación.
        const reserved = await tx
          .update(listings)
          .set({ status: 'RESERVED' })
          .where(and(eq(listings.id, order.listingId), eq(listings.status, 'ACTIVE')))
          .returning({ id: listings.id });
        if (!reserved.length) return { order, result: 'REFUND' as const };
        await this.applyOrderStatus(orderId, 'PAID', tx);
        return { order, result: 'RECOVERED' as const };
      }

      if (status === 'APPROVED' && canTransition(order.status, 'PAID')) {
        await this.applyOrderStatus(orderId, 'PAID', tx);
        return { order, result: 'PAID' as const };
      }
      if (status === 'REJECTED' && canTransition(order.status, 'CANCELLED')) {
        await this.applyOrderStatus(orderId, 'CANCELLED', tx);
      } else if (status === 'REFUNDED' && canTransition(order.status, 'REFUNDED')) {
        await this.applyOrderStatus(orderId, 'REFUNDED', tx);
      }
      return { order, result: 'NONE' as const };
    });

    if (!order) {
      this.logger.warn(`Webhook de pago para un pedido inexistente: ${orderId}`);
      return;
    }

    if (result === 'PAID' || result === 'RECOVERED') {
      await this.notifications.send({
        userId: order.sellerId,
        title: '¡Vendiste un árbol!',
        body: 'El pago fue aprobado. Prepara el envío y genera la guía.',
        link: `/orders/${orderId}`,
      });
    }
    if (result === 'RECOVERED') {
      await this.notifications.send({
        userId: order.buyerId,
        title: 'Compra confirmada',
        body: 'Tu pago fue aprobado y el árbol es tuyo. Te avisaremos cuando vaya en camino.',
        link: `/orders/${orderId}`,
      });
    }

    // La llamada a la pasarela va fuera de la transacción para no retener el bloqueo.
    const refunded =
      result === 'REFUNDED' || (result === 'REFUND' && (await this.refund(orderId, providerRef)));
    if (refunded) {
      await this.notifications.send({
        userId: order.buyerId,
        title: 'Te reembolsamos tu pago',
        body: 'El árbol ya no estaba disponible cuando se aprobó tu pago, así que te devolvimos el total.',
        link: `/orders/${orderId}`,
      });
    }
  }

  /** Reembolsa el pago. Si falla, responde con error para que la pasarela repita el aviso. */
  private async refund(orderId: string, providerRef: string) {
    try {
      await this.payment.refund(providerRef);
    } catch (err) {
      this.logger.error(`Reembolso pendiente del pedido ${orderId}: ${(err as Error).message}`);
      throw new BadGatewayException('No se pudo confirmar el reembolso');
    }
    return this.markRefunded(orderId, providerRef);
  }

  /** Devuelve `false` si otro aviso ya lo había marcado, para no notificar dos veces. */
  private async markRefunded(orderId: string, providerRef: string, db: DbClient = this.db) {
    const updated = await db
      .update(payments)
      .set({ status: 'REFUNDED' })
      .where(
        and(
          eq(payments.orderId, orderId),
          eq(payments.providerRef, providerRef),
          eq(payments.status, 'APPROVED'),
        ),
      )
      .returning({ id: payments.id });
    return updated.length > 0;
  }

  /** Actualiza el pedido y mantiene la publicación sincronizada. */
  private async applyOrderStatus(orderId: string, status: OrderStatus, db: DbClient = this.db) {
    const [order] = await db
      .update(orders)
      .set({ status })
      .where(eq(orders.id, orderId))
      .returning();
    const listingStatus =
      status === 'PAID' ? 'SOLD' : status === 'CANCELLED' || status === 'REFUNDED' ? 'ACTIVE' : null;
    if (listingStatus) {
      await db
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
