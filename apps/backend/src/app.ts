import express from "express";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { corsMiddleware } from "./config/cors.js";
import { securityMiddleware } from "./config/security.js";
import healthRoutes from "./routes/index.js";
import { notFoundMiddleware, errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.set("trust proxy", 1);

app.disable("x-powered-by");

app.use(securityMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: "2mb" }));
// TEMPORARY DEBUG ROUTE
app.get("/api/v1/debug-check", (req, res) => {
  console.log("LITERAL DEBUG ROUTE HIT");

  res.status(200).json({
    success: true,
    message: "Literal debug route is working",
    timestamp: new Date().toISOString(),
  });
});
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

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

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to Fortuna Connect Hub API",
    version: "1.0.0",
    docs: `${env.API_PREFIX}/health`,
  });
});

app.get(`${env.API_PREFIX}/debug-check`, (_req, res) => {
  res.json({
    success: true,
    message: "Correct backend process is responding",
    apiPrefix: env.API_PREFIX,
  });
});


console.log("========== ROUTE DEBUG ==========");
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

console.log("=================================");


app.use(env.API_PREFIX, healthRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
