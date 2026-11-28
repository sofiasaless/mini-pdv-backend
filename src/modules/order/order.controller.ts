import { NextFunction, Request, Response, Router } from "express";
import { validateDto } from "../../common/middlewares/validate";
import { authMiddleware } from "../auth/middleware/auth.middleware";
import { employeeMiddleware } from "../auth/middleware/employee.middleware";
import { requireManager } from "../auth/middleware/role.middleware";
import {
  CreateOrderDto,
  TransferOrderItemsDto,
  UpdateOrderItemsDto,
} from "./dto/order.dto";
import { orderService } from "./order.service";

export const orderRouter = Router();

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };

orderRouter.get(
  "/",
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    res.json(await orderService.listByRestaurant(req.user!.restaurantRef));
  }),
);

orderRouter.get(
  "/history",
  authMiddleware(),
  employeeMiddleware(),
  requireManager(),
  asyncHandler(async (req: Request, res: Response) => {
    res.json(await orderService.listHistory(req.user!.restaurantRef));
  }),
);

orderRouter.get(
  "/:id",
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    const order = await orderService.findByIdScoped(
      req.params.id,
      req.user!.restaurantRef,
    );
    if (!order) {
      res.status(404).json({ message: "Order not found" });
      return;
    }
    res.json(order);
  }),
);

orderRouter.post(
  "/",
  authMiddleware(),
  validateDto(CreateOrderDto),
  asyncHandler(async (req: Request, res: Response) => {
    req.body.restaurantRef = req.user!.restaurantRef;
    const order = await orderService.create(req.body);
    res.status(201).json(order);
  }),
);

orderRouter.post(
  "/transfer",
  authMiddleware(),
  employeeMiddleware(),
  requireManager(),
  validateDto(TransferOrderItemsDto),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await orderService.transferOrderItems(
      req.user!.restaurantRef,
      req.body as TransferOrderItemsDto,
    );
    res.json(result);
  }),
);

orderRouter.put(
  "/remove-items/:id",
  authMiddleware(),
  employeeMiddleware(),
  requireManager(),
  validateDto(UpdateOrderItemsDto),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await orderService.removeOrderItem(
      req.params.id as string,
      req.user!.restaurantRef,
      req.body as UpdateOrderItemsDto,
    );
    res.json(updated ?? null);
  }),
);

orderRouter.put(
  "/add-items/:id",
  authMiddleware(),
  validateDto(UpdateOrderItemsDto),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await orderService.addOrderItem(
      req.params.id as string,
      req.user!.restaurantRef,
      req.body as UpdateOrderItemsDto,
    );
    res.json(updated);
  }),
);

orderRouter.put(
  "/request-bill/:id",
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await orderService.requestBill(
      req.params.id as string,
      req.user!.restaurantRef,
    );
    res.json(updated);
  }),
);

orderRouter.put(
  "/finish/:id",
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await orderService.finishOrder(
      req.params.id as string,
      req.user!.restaurantRef,
    );
    res.json(updated);
  }),
);

orderRouter.put(
  "/reopen/:id",
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await orderService.reopenOrder(
      req.params.id as string,
      req.user!.restaurantRef,
    );
    res.json(updated);
  }),
);

orderRouter.delete(
  "/:id",
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    const removed = await orderService.removeScoped(
      req.params.id,
      req.user!.restaurantRef,
    );
    if (!removed) {
      res.status(404).json({ message: "Order not found" });
      return;
    }
    res.status(204).send();
  }),
);
