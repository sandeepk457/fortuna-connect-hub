
import { ApiError } from "../../../utils/ApiError.js";
import { productsRepository } from "./products.repository.js";
import type {
  CreateProductInput,
  ProductListQuery,
  UpdateProductInput,
  UpdateProductStatusInput,
} from "./products.validator.js";

export const productsService = {
  async getProducts(
    tenantId: string,
    query: ProductListQuery
  ) {
    return productsRepository.findAll(tenantId, query);
  },

  async getProductById(
    tenantId: string,
    productId: string
  ) {
    const product = await productsRepository.findById(
      tenantId,
      productId
    );

    if (!product) {
      throw new ApiError(
        404,
        "Product not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    return product;
  },

  async createProduct(
    tenantId: string,
    data: CreateProductInput
  ) {
    const existingSku = await productsRepository.findBySku(
      tenantId,
      data.sku
    );

    if (existingSku) {
      throw new ApiError(
        409,
        "A product with this SKU already exists.",
        "DUPLICATE_PRODUCT_SKU"
      );
    }

    if (data.categoryId) {
      const categoryExists =
        await productsRepository.categoryExists(
          tenantId,
          data.categoryId
        );

      if (!categoryExists) {
        throw new ApiError(
          400,
          "Selected category does not exist in this tenant.",
          "INVALID_PRODUCT_CATEGORY"
        );
      }
    }

    return productsRepository.create(tenantId, data);
  },

  async updateProduct(
    tenantId: string,
    productId: string,
    data: UpdateProductInput
  ) {
    await this.getProductById(tenantId, productId);

    const existingSku = await productsRepository.findBySku(
      tenantId,
      data.sku,
      productId
    );

    if (existingSku) {
      throw new ApiError(
        409,
        "Another product already uses this SKU.",
        "DUPLICATE_PRODUCT_SKU"
      );
    }

    if (data.categoryId) {
      const categoryExists =
        await productsRepository.categoryExists(
          tenantId,
          data.categoryId
        );

      if (!categoryExists) {
        throw new ApiError(
          400,
          "Selected category does not exist in this tenant.",
          "INVALID_PRODUCT_CATEGORY"
        );
      }
    }

    const updatedProduct = await productsRepository.update(
      tenantId,
      productId,
      data
    );

    if (!updatedProduct) {
      throw new ApiError(
        404,
        "Product not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    return updatedProduct;
  },

  async updateProductStatus(
    tenantId: string,
    productId: string,
    data: UpdateProductStatusInput
  ) {
    const updatedProduct =
      await productsRepository.updateStatus(
        tenantId,
        productId,
        data.status
      );

    if (!updatedProduct) {
      throw new ApiError(
        404,
        "Product not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    return updatedProduct;
  },

  async deleteProduct(
    tenantId: string,
    productId: string
  ) {
    await this.getProductById(tenantId, productId);

    const deleted = await productsRepository.delete(
      tenantId,
      productId
    );

    if (!deleted) {
      throw new ApiError(
        404,
        "Product not found.",
        "PRODUCT_NOT_FOUND"
      );
    }

    return { id: productId };
  },
};