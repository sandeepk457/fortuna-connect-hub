
import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.js";

export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const user = req.currentUser;

    if (!user) {
      return next(
        new ApiError(401, "Authentication required", "UNAUTHORIZED")
      );
    }

    if (!allowedRoles.includes(user.role)) {
      return next(
        new ApiError(403, "You do not have permission for this action", "FORBIDDEN")
      );
    }

    next();
  };
}
