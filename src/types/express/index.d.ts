import type { UserRole } from '../../modules/user/user.entity';

declare global {
  namespace Express {
    export interface Request {
      user?: {
        restaurantRef: string;
        userId?: string;
        role?: UserRole;
      };
    }
  }
}

export {};
