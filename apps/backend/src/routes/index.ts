
import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { checkDatabaseConnection } from "../config/database.js";

import usersRoutes from "../modules/users/users.routes.js";
import { authRoutes } from "../modules/auth/auth.routes.js";

import tenantsRoutes from "../modules/tenants/tenants.routes.js";
import categoriesRoutes from "../modules/catalog/categories/categories.routes.js";
import productsRoutes from "../modules/catalog/products/products.routes.js";
import pricingRoutes from "../modules/commercial/pricing/pricing.routes.js";
import promotionsRoutes from "../modules/commercial/promotions/promotions.routes.js";
import publishingRoutes from "../modules/publishing/publishing.routes.js";
import mediaRoutes from "../modules/content/media/media.routes.js";
import bannersRoutes from "../modules/content/banners/banners.routes.js";
import websitesRoutes from "../modules/integrations/websites/websites.routes.js";
import storefrontRoutes from "../modules/storefront/storefront.routes.js";
import menuManagementRoutes from "../modules/menu-management.routes.js";
const router = Router();

console.log("MAIN ROUTER INSTANCE CREATED");
console.log("✅ MAIN API ROUTER LOADED");

// Health check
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

    const healthy = database.connected;

    res.status(healthy ? 200 : 503).json(
      new ApiResponse(
        healthy
          ? "Fortuna Connect Hub API is running"
          : "Database connection unavailable",
        {
          service: "Fortuna Connect Hub Backend",
          status: healthy ? "healthy" : "unhealthy",
          timestamp: new Date().toISOString(),
          database,
        }
      )
    );
  })
);

// Main router debug
router.get("/router-debug", (_req, res) => {
  console.log("MAIN ROUTER DEBUG HIT");

  res.status(200).json({
    success: true,
    message: "Main API router is working",
  });
});

// Auth module
router.use("/auth", authRoutes);

// Users module
router.use("/users", usersRoutes);


// --------------------------------------------------
// TENANT MASTER DEBUG ROUTE
// IMPORTANT: Keep this BEFORE tenantsRoutes mount
// --------------------------------------------------
router.get("/tenants/direct-debug", (_req, res) => {
  console.log("🔥 MAIN ROUTER TENANT DEBUG HIT");

  res.status(200).json({
    success: true,
    message: "Main router tenant path working",
  });
});

// Tenants module
router.use("/tenants", tenantsRoutes);

// --------------------------------------------------
// ROUTE REGISTRATION DEBUG LOGS
// --------------------------------------------------

console.log("========== MAIN ROUTER ROUTE CHECK ==========");

console.log(
  (router as any).stack?.map((layer: any) => ({
    path: layer.route?.path,
    methods: layer.route?.methods,
    name: layer.name,
  }))
);

console.log("=============================================");



console.log("========== TENANTS ROUTER DEBUG ==========");

console.log(
  (tenantsRoutes as any).stack?.map((layer: any) => ({
    path: layer.route?.path,
    methods: layer.route?.methods,
    name: layer.name,
  }))
);

console.log("==========================================");



console.log("========== USERS ROUTER DEBUG ==========");
console.log("USERS ROUTER TYPE:", typeof usersRoutes);

console.log(
  (usersRoutes as any).stack?.map((layer: any) => ({
    path: layer.route?.path,
    methods: layer.route?.methods,
    name: layer.name,
  }))
);

console.log("========================================");


console.log("✅ TENANT MASTER ROUTES REGISTERED");


// Category Master
router.use("/categories", categoriesRoutes);

console.log("✅ CATEGORY MASTER ROUTES REGISTERED");

// Product Master
router.use("/products", productsRoutes);

console.log("✅ PRODUCT MASTER ROUTES REGISTERED");

// Pricing Management
router.use("/pricing", pricingRoutes);

console.log("✅ PRICING MANAGEMENT ROUTES REGISTERED");

// Promotions & Offers
router.use("/promotions", promotionsRoutes);

console.log("✅ PROMOTIONS & OFFERS ROUTES REGISTERED");

// Publishing
router.use("/publishing", publishingRoutes);

console.log("✅ PUBLISHING ROUTES REGISTERED");


// Media Management
router.use("/media", mediaRoutes);  

console.log("✅ MEDIA MANAGEMENT ROUTES REGISTERED");

// Banner Management
router.use("/banners", bannersRoutes);

console.log("✅ BANNER MANAGEMENT ROUTES REGISTERED");

// Website Management
router.use("/websites", websitesRoutes);

console.log("✅ WEBSITE MANAGEMENT ROUTES REGISTERED");

// Storefront
router.use("/storefront", storefrontRoutes);

console.log("✅ STOREFRONT ROUTES REGISTERED");

// Menu Management
router.use("/menus", menuManagementRoutes);

console.log("✅ MENU MANAGEMENT ROUTES REGISTERED");

export default router;
