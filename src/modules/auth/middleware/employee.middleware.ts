import { NextFunction, Request, Response } from "express";
import { userService } from "../../user/user.service";
import { UserRole } from "../../user/user.entity";

const EMPLOYEE_HEADER = "x-employee-id";

/**
 * Identifica o funcionário que está operando a partir do header
 * `X-Employee-Id` e resolve o seu papel no cadastro.
 *
 * Sem o header, a requisição é tratada como o proprietário do
 * restaurante (gerente), permitindo o primeiro acesso.
 */
export function employeeMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const restaurantRef = req.user!.restaurantRef;
      const employeeId = req.header(EMPLOYEE_HEADER);

      if (!employeeId) {
        req.user = { ...req.user!, role: UserRole.MANAGER };
        return next();
      }

      const employee = await userService.findById(employeeId);

      if (!employee || employee.restaurantRef !== restaurantRef) {
        return res.status(401).json({ message: "Funcionário não identificado" });
      }

      req.user = {
        restaurantRef,
        userId: employee.id,
        role: employee.type,
      };

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
