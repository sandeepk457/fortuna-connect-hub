
import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { publishingController } from "./publishing.controller.js";

const router = Router();

// Authentication required for all publishing APIs
router.use(authMiddleware);

// Dashboard statistics
router.get(
  "/stats",
  asyncHandler(publishingController.getPublishingStats)
);

// Publishing schedules list
router.get(
  "/schedules",
  asyncHandler(publishingController.getPublishingSchedules)
);

// Cancel publishing schedule
router.delete(
  "/schedules/:scheduleId",
  asyncHandler(publishingController.cancelPublishingSchedule)
);

// Sync source modules
router.post(
  "/sync",
  asyncHandler(publishingController.syncSourceModules)
);

// Publishing list
router.get(
  "/",
  asyncHandler(publishingController.getPublishingList)
);

// Create publishing record
router.post(
  "/",
  asyncHandler(publishingController.createPublishing)
);

// Publishing details
router.get(
  "/:id",
  asyncHandler(publishingController.getPublishingById)
);

// Create new version
router.post(
  "/:id/versions",
  asyncHandler(publishingController.createPublishingVersion)
);

// Get specific version
router.get(
  "/:id/versions/:versionId",
  asyncHandler(publishingController.getPublishingVersion)
);

// Update publishing status
router.patch(
  "/:id/status",
  asyncHandler(publishingController.updatePublishingStatus)
);

// Publishing history
router.get(
  "/:id/history",
  asyncHandler(publishingController.getPublishingHistory)
);

// Create publishing schedule
router.post(
  "/:id/schedules",
  asyncHandler(publishingController.createPublishingSchedule)
);

export default router;
