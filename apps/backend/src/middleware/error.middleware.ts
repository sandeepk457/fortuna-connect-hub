import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.js";

export function notFoundMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, "NOT_FOUND"));
}

export function errorMiddleware(
  error: Error | ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const apiError = error instanceof ApiError ? error : null;
  const statusCode = apiError?.statusCode ?? 500;

  logger.error(error.message, {
    stack: error.stack,
    statusCode,
  });

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500 && env.NODE_ENV === "production"
        ? "Internal server error"
        : error.message,
    code: apiError?.code ?? "INTERNAL_SERVER_ERROR",
    errors: apiError?.errors ?? [],
    ...(env.NODE_ENV === "development" && !apiError
      ? { stack: error.stack }
      : {}),
  });
}
