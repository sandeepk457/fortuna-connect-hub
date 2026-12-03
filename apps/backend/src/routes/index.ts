import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { checkDatabaseConnection } from "../config/database.js";

const router = Router();

router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    let database;

    try {
      database = await checkDatabaseConnection();
    } catch {
      database = {
        configured: true,
        connected: false,
        message: "Database connection failed",
      };
    }

    res.status(200).json(
      new ApiResponse("Fortuna Connect Hub API is running", {
        service: "Fortuna Connect Hub Backend",
        status: "healthy",
        timestamp: new Date().toISOString(),
        database,
      })
    );
  })
);

export default router;
