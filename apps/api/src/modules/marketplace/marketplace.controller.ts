import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public, Roles } from '../../common/auth.decorators';
import { ListingsService } from './listings.service';
import {
  CreateListingDto,
  CreateOrderDto,
  ListingsQueryDto,
  UpdateListingDto,
  UpdateShipmentStatusDto,
} from './marketplace.dto';
import { OrdersService } from './orders.service';

@ApiTags('Venta: publicaciones')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Public()
  @Get()
  browse(@Query() query: ListingsQueryDto) {
    return this.listings.browse(query);
  }

  @ApiBearerAuth()
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.listings.mine(user.id);
  }

  @Public()
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.listings.getPublic(id);
  }

  @ApiBearerAuth()
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateListingDto) {
    return this.listings.create(user.id, dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateListingDto,
  ) {
    return this.listings.update(user.id, id, dto);
  }

  @ApiBearerAuth()
  @Post(':id/publish')
  @HttpCode(200)
  publish(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.listings.publish(user.id, id);
  }

  @ApiBearerAuth()
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.listings.cancel(user.id, id);
  }
}

@ApiTags('Venta: pedidos, cobro y envío')
@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @ApiBearerAuth()
  @Get('orders')
  list(@CurrentUser() user: AuthUser) {
    return this.orders.list(user.id);
  }

  @ApiBearerAuth()
  @Get('orders/:id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.get(user.id, id);
  }

  /** Inicia la compra y devuelve `checkoutUrl` para pagar. */
  @ApiBearerAuth()
  @Post('orders')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateOrderDto) {
    return this.orders.create(user.id, dto);
  }

  /** El vendedor genera la guía de envío. */
  @ApiBearerAuth()
  @Post('orders/:id/ship')
  ship(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.ship(user.id, id);
  }

  /** Webhook de la pasarela de pago (Mercado Pago o el proveedor de prueba). */
  @Public()
  @Post('webhooks/payments')
  @HttpCode(200)
  paymentWebhook(
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() body: unknown,
  ) {
    return this.orders.handlePaymentWebhook(headers, body);
  }

  /**
   * Cambia el estado del envío. Con una paquetería real esto lo haría su webhook;
   * por ahora lo usa un administrador o el entorno de pruebas.
   */
  @ApiBearerAuth()
  @Roles('ADMIN')
  @Patch('orders/:id/shipment')
  updateShipment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateShipmentStatusDto) {
    return this.orders.updateShipment(id, dto.status);
  }
}
