import { BaseEntity } from '../../common/base/base.entity';
import { MenuItem } from '../menu-item/menu-item.entity';

export enum OrderStatus {
  OCCUPIED = 'Ocupada',
  CLOSED = 'Fechada',
  FINISHED = 'Encerrado',
}

export interface OrderItemSnapshot extends Pick<MenuItem, 'price' | 'title'> {
  id: string;
  quantity: number;
  createdAt: Date;
}

export class Order extends BaseEntity {
  orderItemSnapshot: OrderItemSnapshot[];
  status: OrderStatus;
  isPaid: boolean;
  finishedAt?: Date;
  restaurantTableRef: string;
  restaurantRef: string;
}
