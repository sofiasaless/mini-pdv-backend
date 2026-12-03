import { Router, Request, Response } from 'express';
import { authService } from './auth.service';
import { validateDto } from '../../common/middlewares/validate';
import { asyncHandler } from '../../common/middlewares/async-handler';
import { authMiddleware } from './middleware/auth.middleware';
import { EmployeeLoginDto } from './dto/employeeLogin.dto';
import { LoginRestaurantDto } from './dto/loginRestaurant.dto';

export const authRouter = Router();

authRouter.post(
  '/login',
  validateDto(LoginRestaurantDto),
  asyncHandler(async (req: Request, res: Response) => {
    const token = await authService.login(req.body);
    res.json({ token });
  })
);

authRouter.post(
  '/employee-login',
  authMiddleware(),
  validateDto(EmployeeLoginDto),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.employeeLogin(req.body, req.user!.restaurantRef);
    res.json(user);
  })
);
