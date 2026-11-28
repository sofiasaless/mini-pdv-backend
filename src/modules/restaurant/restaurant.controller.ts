import { Router, Request, Response, NextFunction } from 'express';
import { restaurantService } from './restaurant.service';
import { validateDto } from '../../common/middlewares/validate';
import { CreateRestaurantDto, UpdateRestaurantDto } from './dto/restaurant.dto';
import { authMiddleware } from '../auth/middleware/auth.middleware';
import { employeeMiddleware } from '../auth/middleware/employee.middleware';
import { requireManager } from '../auth/middleware/role.middleware';

export const restaurantRouter = Router();

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };

restaurantRouter.get(
  '/me',
  authMiddleware(),
  asyncHandler(async (req: Request, res: Response) => {
    const restaurant = await restaurantService.findById(req.user!.restaurantRef);
    if (!restaurant) {
      res.status(404).json({ message: 'Restaurant not found' });
      return;
    }
    res.json(restaurant);
  })
);

restaurantRouter.post(
  '/',
  validateDto(CreateRestaurantDto),
  asyncHandler(async (req: Request, res: Response) => {
    const restaurant = await restaurantService.createOne(req.body);
    res.status(201).json(restaurant);
  })
);

restaurantRouter.put(
  '/',
  authMiddleware(),
  employeeMiddleware(),
  requireManager(),
  validateDto(UpdateRestaurantDto),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await restaurantService.update(req.user!.restaurantRef, req.body);
    if (!updated) {
      res.status(404).json({ message: 'Restaurant not found' });
      return;
    }
    res.json(updated);
  })
);

restaurantRouter.delete(
  '/',
  authMiddleware(),
  employeeMiddleware(),
  requireManager(),
  asyncHandler(async (req: Request, res: Response) => {
    const removed = await restaurantService.remove(req.user!.restaurantRef);
    if (!removed) {
      res.status(404).json({ message: 'Restaurant not found' });
      return;
    }
    res.status(204).send();
  })
);