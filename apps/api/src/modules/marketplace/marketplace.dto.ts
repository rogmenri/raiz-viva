import { PartialType } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class CreateListingDto {
  @IsUUID() treeId: string;
  @IsString() @MaxLength(120) title: string;
  @IsString() @MaxLength(4000) description: string;
  /** Precio en centavos: 150000 = $1,500.00 MXN */
  @IsInt() @Min(1000) @Max(100_000_000) priceCents: number;
}

export class UpdateListingDto extends PartialType(CreateListingDto) {}

export class ListingsQueryDto {
  @IsOptional() @IsUUID() speciesId?: string;
  @IsOptional() @IsIn(['PREBONSAI', 'BONSAI']) stage?: 'PREBONSAI' | 'BONSAI';
}

export class CreateOrderDto {
  @IsUUID() listingId: string;
  @IsUUID() shippingAddressId: string;
}

export class UpdateShipmentStatusDto {
  @IsIn(['IN_TRANSIT', 'DELIVERED', 'RETURNED'])
  status: 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED';
}
