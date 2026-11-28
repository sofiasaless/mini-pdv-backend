import { Router, Request, Response, NextFunction } from 'express';
import { userService } from './user.service';
import { validateDto } from '../../common/middlewares/validate';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { authMiddleware } from '../auth/middleware/auth.middleware';
import { employeeMiddleware } from '../auth/middleware/employee.middleware';
import { requireManager } from '../auth/middleware/role.middleware';
import { UserRole } from './user.entity';

export const userRouter = Router();

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };

const managerOnly = [authMiddleware(), employeeMiddleware(), requireManager()];

const LAST_MANAGER_MESSAGE =
  'O restaurante precisa de ao menos um gerente.';

userRouter.get(
  '/',
  ...managerOnly,
  asyncHandler(async (req: Request, res: Response) => {
    const users = await userService.listByRestaurant(req.user!.restaurantRef);
    res.json(users.map((user) => userService.sanitize(user)));
  })
);

userRouter.get(
  '/:id',
  ...managerOnly,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.findByIdScoped(req.params.id, req.user!.restaurantRef);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json(userService.sanitize(user));
  })
);

userRouter.post(
  '/',
  ...managerOnly,
  validateDto(CreateUserDto),
  asyncHandler(async (req: Request, res: Response) => {
    req.body.restaurantRef = req.user!.restaurantRef;
    const user = await userService.create(req.body);
    res.status(201).json(userService.sanitize(user));
  })
);

userRouter.put(
  '/:id',
  ...managerOnly,
  validateDto(UpdateUserDto),
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await userService.findByIdScoped(
      req.params.id,
      req.user!.restaurantRef,
    );
    if (!existing) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const isDemotingLastManager =
      existing.type === UserRole.MANAGER &&
      req.body.type === UserRole.WAITER &&
      (await userService.countManagers(req.user!.restaurantRef)) <= 1;

    if (isDemotingLastManager) {
      res.status(409).json({ message: LAST_MANAGER_MESSAGE });
      return;
    }

    const updated = await userService.updateScoped(
      req.params.id,
      req.user!.restaurantRef,
      req.body,
    );
    if (!updated) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json(userService.sanitize(updated));
  })
);

userRouter.delete(
  '/:id',
  ...managerOnly,
  asyncHandler(async (req: Request, res: Response) => {
    const existing = await userService.findByIdScoped(
      req.params.id,
      req.user!.restaurantRef,
    );
    if (!existing) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const isDeletingLastManager =
      existing.type === UserRole.MANAGER &&
      (await userService.countManagers(req.user!.restaurantRef)) <= 1;

    if (isDeletingLastManager) {
      res.status(409).json({ message: LAST_MANAGER_MESSAGE });
      return;
    }

    await userService.removeScoped(req.params.id, req.user!.restaurantRef);
    res.status(204).send();
  })
);
