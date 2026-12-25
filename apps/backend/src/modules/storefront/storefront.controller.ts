import type { Request, Response } from "express";
import { storefrontService } from "./storefront.service.js";

const ALLOWED_CONTENT_TYPES = [
  "products",
  "categories",
  "pricing",
  "promotions",
  "banners",
  "website_content",
] as const;

export const storefrontController = {
  async getHome(req: Request, res: Response) {
    const tenantSlug = typeof req.params.tenantSlug === "string"
      ? req.params.tenantSlug
      : req.params.tenantSlug[0];

    const data = await storefrontService.getHome(tenantSlug);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Storefront tenant not found or inactive.",
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  },

  async getContent(req: Request, res: Response) {
    const tenantSlug = typeof req.params.tenantSlug === "string"
      ? req.params.tenantSlug
      : req.params.tenantSlug[0];
    const contentType = typeof req.params.contentType === "string"
      ? req.params.contentType
      : req.params.contentType[0];

    if (
      !ALLOWED_CONTENT_TYPES.includes(
        contentType as (typeof ALLOWED_CONTENT_TYPES)[number]
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid storefront content type.",
      });
    }

    const data = await storefrontService.getContent(
      tenantSlug,
      contentType as (typeof ALLOWED_CONTENT_TYPES)[number]
    );

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Storefront tenant not found or inactive.",
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  },

  async getPage(req: Request, res: Response) {
    const { tenantSlug, slug } = req.params;

    const page = await storefrontService.getPage(
      typeof tenantSlug === "string" ? tenantSlug : tenantSlug[0],
      typeof slug === "string" ? slug : slug[0]
    );

    if (!page) {
      return res.status(404).json({
        success: false,
        message: "Published page not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: page,
    });
  },
};