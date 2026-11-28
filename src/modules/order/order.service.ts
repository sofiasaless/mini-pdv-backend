import { randomUUID } from "crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { BaseService } from "../../common/base/base.service";
import { Collections } from "../../common/enum/collections.enum";
import { HttpError } from "../../common/errors/http.error";
import {
  CreateOrderDto,
  TransferOrderItemsDto,
  UpdateOrderItemsDto
} from "./dto/order.dto";
import { Order, OrderStatus } from "./order.entity";

const LEGACY_FREE_STATUS = "Livre";

export class OrderService extends BaseService<Order> {
  constructor() {
    super(Collections.ORDERS);
  }

  protected mapDoc(doc: FirebaseFirestore.DocumentSnapshot): Order {
    const order = super.mapDoc(doc);

    if ((order.status as string) === LEGACY_FREE_STATUS) {
      order.status = OrderStatus.FINISHED;
    }

    order.orderItemSnapshot = (order.orderItemSnapshot ?? []).map((item) => ({
      ...item,
      createdAt:
        (item.createdAt as unknown as Timestamp)?.toDate?.() ?? item.createdAt,
    }));

    order.finishedAt =
      (order.finishedAt as unknown as Timestamp)?.toDate?.() ??
      order.finishedAt;

    return order;
  }

  async create(data: CreateOrderDto): Promise<Order> {
    const previousOrders = await this.setup()
      .where("restaurantTableRef", "==", data.restaurantTableRef)
      .where("isPaid", "==", false)
      .get();

    const emptyOrders = previousOrders.docs.filter(
      (doc) => (doc.data().orderItemSnapshot ?? []).length === 0,
    );
    const pendingOrders = previousOrders.docs.filter(
      (doc) => (doc.data().orderItemSnapshot ?? []).length > 0,
    );

    if (emptyOrders.length > 0) {
      await Promise.all(emptyOrders.map((doc) => doc.ref.delete()));
    }

    if (pendingOrders.length !== 0) {
      throw new HttpError(409, "Mesa com pedido pendente.");
    }

    const docRef = this.setup().doc();
    const entity = {
      ...data,
      id: docRef.id,
      createdAt: new Date(),
    } as Order;
    await docRef.set(entity);
    return entity;
  }

  private async requireOrder(
    id: string,
    restaurantRef: string,
  ): Promise<Order> {
    const order = await this.findByIdScoped(id, restaurantRef);
    if (!order) {
      throw new HttpError(404, "Pedido não encontrado");
    }
    return order;
  }

  private assertStatus(order: Order, expected: OrderStatus): void {
    if (order.status !== expected) {
      throw new HttpError(
        409,
        `Transição inválida: pedido está "${order.status}" e deveria estar "${expected}".`,
      );
    }
  }

  async addOrderItem(
    id: string,
    restaurantRef: string,
    data: UpdateOrderItemsDto,
  ): Promise<Order> {
    const order = await this.requireOrder(id, restaurantRef);
    this.assertStatus(order, OrderStatus.OCCUPIED);

    await this.setup()
      .doc(id)
      .update({
        orderItemSnapshot: FieldValue.arrayUnion(...data.orderItemSnapshot),
      });

    return (await this.findById(id))!;
  }

  async removeOrderItem(
    id: string,
    restaurantRef: string,
    data: UpdateOrderItemsDto,
  ): Promise<Order | undefined> {
    const order = await this.requireOrder(id, restaurantRef);
    this.assertStatus(order, OrderStatus.OCCUPIED);

    const removedIds = new Set(data.orderItemSnapshot.map((item) => item.id));
    const remaining = (order.orderItemSnapshot ?? []).filter(
      (item) => !removedIds.has(item.id),
    );

    if (remaining.length === 0) {
      await this.setup().doc(id).delete();
      return undefined;
    }

    await this.setup().doc(id).update({ orderItemSnapshot: remaining });
    return this.findById(id);
  }

  async transferOrderItems(
    restaurantRef: string,
    data: TransferOrderItemsDto,
  ): Promise<{ source: Order | null; destination: Order }> {
    const db = this.getDb();
    const ordersCollection = this.setup();
    const tablesCollection = db.collection(Collections.RESTAURANT_TABLES);

    return db.runTransaction(async (transaction) => {
      const sourceRef = ordersCollection.doc(data.sourceOrderId);
      const sourceSnapshot = await transaction.get(sourceRef);

      if (!sourceSnapshot.exists) {
        throw new HttpError(404, "Pedido de origem não encontrado");
      }

      const source = this.mapDoc(sourceSnapshot);
      if (source.restaurantRef !== restaurantRef) {
        throw new HttpError(404, "Pedido de origem não encontrado");
      }
      this.assertStatus(source, OrderStatus.OCCUPIED);

      if (source.restaurantTableRef === data.destinationTableId) {
        throw new HttpError(
          409,
          "Mesa de destino deve ser diferente da mesa de origem",
        );
      }

      const destinationTableRef = tablesCollection.doc(
        data.destinationTableId,
      );
      const destinationTableSnapshot =
        await transaction.get(destinationTableRef);

      if (!destinationTableSnapshot.exists) {
        throw new HttpError(404, "Mesa de destino não encontrada");
      }

      const destinationTable = destinationTableSnapshot.data()!;
      if (destinationTable.restaurantRef !== restaurantRef) {
        throw new HttpError(404, "Mesa de destino não encontrada");
      }

      const destinationPendingSnapshot = await transaction.get(
        ordersCollection
          .where("restaurantTableRef", "==", data.destinationTableId)
          .where("isPaid", "==", false),
      );

      const destinationPending = destinationPendingSnapshot.docs
        .map((doc) => ({ doc, order: this.mapDoc(doc) }))
        .filter((entry) => entry.order.status !== OrderStatus.FINISHED);

      if (
        destinationPending.some(
          (entry) => entry.order.status === OrderStatus.CLOSED,
        )
      ) {
        throw new HttpError(
          409,
          "Mesa de destino está aguardando pagamento",
        );
      }

      const destinationEntry = destinationPending.find(
        (entry) => entry.order.status === OrderStatus.OCCUPIED,
      );

      const selectedIds = new Set(data.itemIds);
      const sourceItems = source.orderItemSnapshot ?? [];
      const movedItems = sourceItems.filter((item) =>
        selectedIds.has(item.id),
      );

      if (movedItems.length !== selectedIds.size) {
        throw new HttpError(
          409,
          "Alguns itens não estão mais disponíveis na mesa de origem",
        );
      }

      const remainingItems = sourceItems.filter(
        (item) => !selectedIds.has(item.id),
      );
      const transferredItems = movedItems.map((item) => ({
        ...item,
        id: randomUUID(),
      }));

      const destinationItems =
        destinationEntry?.order.orderItemSnapshot ?? [];
      const destinationOrderItems = [
        ...destinationItems,
        ...transferredItems,
      ];

      if (remainingItems.length === 0) {
        transaction.delete(sourceRef);
      } else {
        transaction.update(sourceRef, { orderItemSnapshot: remainingItems });
      }

      let destinationOrderId: string;
      let destinationCreatedAt: Date;

      if (destinationEntry) {
        destinationOrderId = destinationEntry.doc.id;
        destinationCreatedAt = destinationEntry.order.createdAt;
        transaction.update(destinationEntry.doc.ref, {
          orderItemSnapshot: destinationOrderItems,
        });
      } else {
        const destinationRef = ordersCollection.doc();
        destinationOrderId = destinationRef.id;
        destinationCreatedAt = new Date();
        transaction.set(destinationRef, {
          id: destinationRef.id,
          createdAt: destinationCreatedAt,
          orderItemSnapshot: transferredItems,
          status: OrderStatus.OCCUPIED,
          isPaid: false,
          restaurantTableRef: data.destinationTableId,
          restaurantRef,
        } as Order);
      }

      return {
        source:
          remainingItems.length === 0
            ? null
            : { ...source, orderItemSnapshot: remainingItems },
        destination: {
          id: destinationOrderId,
          createdAt: destinationCreatedAt,
          orderItemSnapshot: destinationOrderItems,
          status: OrderStatus.OCCUPIED,
          isPaid: false,
          restaurantTableRef: data.destinationTableId,
          restaurantRef,
        } as Order,
      };
    });
  }

  async requestBill(id: string, restaurantRef: string): Promise<Order> {
    const order = await this.requireOrder(id, restaurantRef);
    this.assertStatus(order, OrderStatus.OCCUPIED);

    await this.setup().doc(id).update({
      status: OrderStatus.CLOSED,
      isPaid: false,
    });

    return (await this.findById(id))!;
  }

  async finishOrder(id: string, restaurantRef: string): Promise<Order> {
    const order = await this.requireOrder(id, restaurantRef);
    this.assertStatus(order, OrderStatus.CLOSED);

    await this.setup().doc(id).update({
      status: OrderStatus.FINISHED,
      isPaid: true,
      finishedAt: new Date(),
    });

    return (await this.findById(id))!;
  }

  async reopenOrder(id: string, restaurantRef: string): Promise<Order> {
    const order = await this.requireOrder(id, restaurantRef);
    this.assertStatus(order, OrderStatus.CLOSED);

    await this.setup().doc(id).update({
      status: OrderStatus.OCCUPIED,
      isPaid: false,
    });

    return (await this.findById(id))!;
  }

  async listHistory(restaurantRef: string): Promise<Order[]> {
    const snapshot = await this.setup()
      .where("restaurantRef", "==", restaurantRef)
      .where("isPaid", "==", true)
      .get();

    return snapshot.docs
      .map((doc) => this.mapDoc(doc))
      .filter((order) => order.status === OrderStatus.FINISHED)
      .sort((a, b) => this.finishedTime(b) - this.finishedTime(a));
  }

  private finishedTime(order: Order): number {
    const date = order.finishedAt ?? order.createdAt;
    return date instanceof Date ? date.getTime() : 0;
  }

  async findByRestaurantTableId(
    restaurantTableId: string,
  ): Promise<Order | undefined> {
    const snapshot = await this.setup()
      .where("restaurantTableRef", "==", restaurantTableId)
      .where("isPaid", "==", false)
      .get();

    const doc = snapshot.docs[0];
    if (!doc) return undefined;

    const order = this.mapDoc(doc);
    if ((order.orderItemSnapshot ?? []).length === 0) {
      await doc.ref.delete();
      return undefined;
    }

    return order;
  }
}

export const orderService = new OrderService();
