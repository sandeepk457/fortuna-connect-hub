
import type { Request, Response } from "express";
import { ApiError } from "../../../utils/ApiError.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";
import { productsService } from "./products.service.js";
import {
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
  updateProductStatusSchema,
} from "./products.validator.js";

export const productsController = {
  async getProducts(req: Request, res: Response) {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        401,
        "Tenant authentication required.",
        "UNAUTHORIZED"
      );
    }

    const parsedQuery = productListQuerySchema.safeParse(
      req.query
    );

    if (!parsedQuery.success) {
      throw new ApiError(
        400,
        "Invalid product filters.",
        "VALIDATION_ERROR"
      );
    }

    const result = await productsService.getProducts(
      tenantId,
      parsedQuery.data
    );

    return res.status(200).json(
      new ApiResponse(
        "Products fetched successfully.",
        result
      )
    );
  },

  async getProductById(req: Request, res: Response) {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        401,
        "Tenant authentication required.",
        "UNAUTHORIZED"
      );
    }

    const productId = req.params.id;

    if (typeof productId !== "string" || !productId) {
      throw new ApiError(
        400,
        "Product ID is required.",
        "INVALID_PRODUCT_ID"
      );
    }

    const product = await productsService.getProductById(
      tenantId,
      productId
    );

    return res.status(200).json(
      new ApiResponse(
        "Product fetched successfully.",
        product
      )
    );
  },

  async createProduct(req: Request, res: Response) {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        401,
        "Tenant authentication required.",
        "UNAUTHORIZED"
      );
    }

    const parsed = createProductSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid product details.",
        "VALIDATION_ERROR"
      );
    }

    const product = await productsService.createProduct(
      tenantId,
      parsed.data
    );

    return res.status(201).json(
      new ApiResponse(
        "Product created successfully.",
        product
      )
    );
  },

  async updateProduct(req: Request, res: Response) {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        401,
        "Tenant authentication required.",
        "UNAUTHORIZED"
      );
    }

    const productId = req.params.id;

    if (typeof productId !== "string" || !productId) {
      throw new ApiError(
        400,
        "Product ID is required.",
        "INVALID_PRODUCT_ID"
      );
    }

    const parsed = updateProductSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid product details.",
        "VALIDATION_ERROR"
      );
    }

    const product = await productsService.updateProduct(
      tenantId,
      productId,
      parsed.data
    );

    return res.status(200).json(
      new ApiResponse(
        "Product updated successfully.",
        product
      )
    );
  },

  async updateProductStatus(req: Request, res: Response) {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        401,
        "Tenant authentication required.",
        "UNAUTHORIZED"
      );
    }

    const productId = req.params.id;

    if (typeof productId !== "string" || !productId) {
      throw new ApiError(
        400,
        "Product ID is required.",
        "INVALID_PRODUCT_ID"
      );
    }

    const parsed = updateProductStatusSchema.safeParse(
      req.body
    );

    if (!parsed.success) {
      throw new ApiError(
        400,
        "Invalid product status.",
        "VALIDATION_ERROR"
      );
    }

    const product = await productsService.updateProductStatus(
      tenantId,
      productId,
      parsed.data
    );

    return res.status(200).json(
      new ApiResponse(
        "Product status updated successfully.",
        product
      )
    );
  },

  async deleteProduct(req: Request, res: Response) {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        401,
        "Tenant authentication required.",
        "UNAUTHORIZED"
      );
    }

    const productId = req.params.id;

    if (typeof productId !== "string" || !productId) {
      throw new ApiError(
        400,
        "Product ID is required.",
        "INVALID_PRODUCT_ID"
      );
    }

    const result = await productsService.deleteProduct(
      tenantId,
      productId
    );

    return res.status(200).json(
      new ApiResponse(
        "Product deleted successfully.",
        result
      )
    );
  },
};