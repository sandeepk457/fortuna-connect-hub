
import express from "express";
import rateLimit from "express-rate-limit";

import { env } from "./config/env.js";
import { corsMiddleware } from "./config/cors.js";
import { securityMiddleware } from "./config/security.js";

import healthRoutes from "./routes/index.js";

import {
  notFoundMiddleware,
  errorMiddleware,
} from "./middleware/error.middleware.js";

const app = express();

// --------------------------------------------------
// APPLICATION CONFIGURATION
// --------------------------------------------------

app.set("trust proxy", 1);
app.disable("x-powered-by");

// --------------------------------------------------
// REQUEST LOGGER - TEMPORARY DEBUG
// Keep this before all middleware
// --------------------------------------------------

app.use((req, _res, next) => {
  console.log(
    "🔥 INCOMING REQUEST:",
    req.method,
    req.originalUrl
  );

  next();
});

// --------------------------------------------------
// GLOBAL MIDDLEWARE
// --------------------------------------------------

app.use(securityMiddleware);
app.use(corsMiddleware);

app.use(express.json({ limit: "2mb" }));

app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// --------------------------------------------------
// RATE LIMITER
// --------------------------------------------------

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
      code: "RATE_LIMIT_EXCEEDED",
    },
  })
);

// --------------------------------------------------
// ROOT ROUTE
// --------------------------------------------------

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Fortuna Connect Hub API",
    version: "1.0.0",
    docs: `${env.API_PREFIX}/health`,
  });
});

// --------------------------------------------------
// APPLICATION DEBUG ROUTES
// TEMPORARY - REMOVE AFTER ROUTING VERIFICATION
// --------------------------------------------------

app.get(`${env.API_PREFIX}/debug-check`, (_req, res) => {
  console.log("🔥 APPLICATION DEBUG ROUTE HIT");

  res.status(200).json({
    success: true,
    message: "Correct backend process is responding",
    apiPrefix: env.API_PREFIX,
    timestamp: new Date().toISOString(),
  });
});

app.get(`${env.API_PREFIX}/tenants/direct-app-debug`, (_req, res) => {
  console.log("🔥 APP LEVEL TENANT DEBUG HIT");

  res.status(200).json({
    success: true,
    message: "Application-level tenant route is working",
    apiPrefix: env.API_PREFIX,
    timestamp: new Date().toISOString(),
  });
});

// --------------------------------------------------
// ROUTER REGISTRATION DEBUG
// --------------------------------------------------

console.log("========== APPLICATION ROUTER DEBUG ==========");

console.log("API PREFIX:", env.API_PREFIX);
console.log("ROUTER TYPE:", typeof healthRoutes);

console.log("ROUTER STACK:");

console.log(
  (healthRoutes as any).stack?.map((layer: any) => ({
    path: layer.route?.path,
    methods: layer.route?.methods,
    name: layer.name,
  }))
);

console.log("===============================================");

// --------------------------------------------------
// MAIN API ROUTER
// --------------------------------------------------

app.use(env.API_PREFIX, healthRoutes);

// --------------------------------------------------
// ERROR HANDLING
// Keep these AFTER all routes
// --------------------------------------------------

app.use(notFoundMiddleware);
app.use(errorMiddleware);

// --------------------------------------------------
// EXPORT APPLICATION
// --------------------------------------------------

export default app;
