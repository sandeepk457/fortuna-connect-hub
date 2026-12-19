
import { Router } from "express";
import { authMiddleware } from "../../../middleware/auth.middleware.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { productsUploadController } from "./products.upload.controller.js";
import { productImageUpload } from "./products.upload.middleware.js";
import { productsController } from "./products.controller.js";
const router = Router();

router.use(authMiddleware);

// Product image upload
router.post(
  "/upload-image",
  productImageUpload.single("image"),
  asyncHandler(productsUploadController.uploadImage)
);


// Product CRUD
router.get(
  "/",
  asyncHandler(productsController.getProducts)
);

router.get(
  "/:id",
  asyncHandler(productsController.getProductById)
);

router.post(
  "/",
  asyncHandler(productsController.createProduct)
);

router.put(
  "/:id",
  asyncHandler(productsController.updateProduct)
);

router.patch(
  "/:id/status",
  asyncHandler(productsController.updateProductStatus)
);


router.delete(
  "/:id",
  asyncHandler(productsController.deleteProduct)
);

export default router;
