import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { OrderStatus } from '../order.entity';

export class OrderItemSnapshotDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsInt()
  @Min(1)
  quantity: number;

  @Type(() => Date)
  @IsDate()
  createdAt: Date;
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemSnapshotDto)
  orderItemSnapshot: OrderItemSnapshotDto[];

  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsBoolean()
  isPaid: boolean;

  @IsString()
  @IsNotEmpty()
  restaurantTableRef: string;
}

export class UpdateOrderItemsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => OrderItemSnapshotDto)
  orderItemSnapshot: OrderItemSnapshotDto[]
}
