import { NextFunction, Request, Response } from "express";
import { UserRole } from "../../user/user.entity";

/**
 * Restringe a rota a gerentes. Deve rodar depois de `employeeMiddleware`,
 * que define `req.user.role` a partir do cadastro do funcionário.
 */
export function requireManager() {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.role !== UserRole.MANAGER) {
      return res
        .status(403)
        .json({ message: "Acesso restrito a gerentes" });
    }

    return next();
  };
}
