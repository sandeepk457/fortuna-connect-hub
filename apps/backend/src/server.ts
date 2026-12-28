import "dotenv/config";
import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/database.js";
import { logger } from "./utils/logger.js";

const server = app.listen(env.PORT, () => {
  logger.info(`Fortuna Connect Hub Backend running on port ${env.PORT}`);
  logger.info(`Environment: ${env.NODE_ENV}`);
  logger.info(`Health URL: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
});

async function shutdown(signal: string) {
  logger.info(`${signal} received. Shutting down gracefully...`);

  server.close(async () => {
    try {
      await pool.end();
      logger.info("Database pool closed.");
      process.exit(0);
    } catch (error) {
      logger.error("Shutdown error:", error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
