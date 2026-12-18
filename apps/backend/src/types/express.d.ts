
import "express-serve-static-core";

declare global {
  namespace Express {
    interface Request {
      currentUser?: {
        id: string;
        tenantId: string;
        username: string;
        email: string;
        fullName: string | null;
        roleId: number;
        role: string;
      };
    }
  }
}

export {};