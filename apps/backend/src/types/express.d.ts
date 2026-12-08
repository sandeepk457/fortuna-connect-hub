
import "express-serve-static-core";

declare module "express-serve-static-core" {
  interface Request {
    currentUser?: {
      id: string;
      username: string;
      email: string;
      fullName: string | null;
      roleId: number;
      role: string;
    };
  }
}
