
import type { Request, Response } from "express";
import type {
  UploadApiErrorResponse,
  UploadApiResponse,
} from "cloudinary";

import cloudinary from "../../../config/cloudinary.js";
import { ApiError } from "../../../utils/ApiError.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";
import { mediaService } from "./media.service.js";

function isValidImageSignature(
  buffer: Buffer,
  mimeType: string
): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

export const mediaController = {
  uploadMedia: async (req: Request, res: Response) => {
    const file = req.file;
    const tenantId = req.currentUser?.tenantId;
    const userId = req.currentUser?.id;

    if (!tenantId) {
      throw new ApiError(
        403,
        "Tenant information is missing.",
        "TENANT_NOT_ASSIGNED"
      );
    }

    if (!file) {
      throw new ApiError(
        400,
        "Please select an image to upload.",
        "IMAGE_REQUIRED"
      );
    }

    if (!isValidImageSignature(file.buffer, file.mimetype)) {
      throw new ApiError(
        400,
        "Invalid image file. Upload a valid JPG, PNG or WebP image.",
        "INVALID_IMAGE_CONTENT"
      );
    }

    const baseFolder =
      process.env.CLOUDINARY_FOLDER ||
      "fortuna-connecthub/media";

    const folder =
      `${baseFolder.replace(/\/+$/, "")}/${tenantId}`;

    const uploaded = await new Promise<UploadApiResponse>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
            transformation: [
              {
                quality: "auto",
                fetch_format: "auto",
              },
            ],
          },
          (
            error?: UploadApiErrorResponse,
            result?: UploadApiResponse
          ) => {
            if (error) {
              reject(error);
              return;
            }

            if (!result) {
              reject(
                new Error("Cloudinary returned an empty response.")
              );
              return;
            }

            resolve(result);
          }
        );

        stream.on("error", reject);
        stream.end(file.buffer);
      }
    ).catch((error: unknown) => {
      console.error("[MEDIA CLOUDINARY UPLOAD ERROR]", error);

      throw new ApiError(
        502,
        "Unable to upload media to Cloudinary.",
        "CLOUDINARY_UPLOAD_FAILED"
      );
    });

    try {
      const media = await mediaService.createMediaAsset(
        tenantId,
        userId || "",
        {
          publicId: uploaded.public_id,
          secureUrl: uploaded.secure_url,
          originalFilename: file.originalname,
          format: uploaded.format,
          resourceType: uploaded.resource_type,
          width: uploaded.width,
          height: uploaded.height,
          fileSize: uploaded.bytes,
          folder,
          altText: req.body?.altText || null,
        }
      );

      return res.status(201).json(
        new ApiResponse(
          "Media uploaded successfully.",
          media
        )
      );
    } catch (error) {
      // Remove the Cloudinary file if database insertion fails.
      try {
        await cloudinary.uploader.destroy(
          uploaded.public_id,
          { resource_type: "image" }
        );
      } catch (cleanupError) {
        console.error(
          "[MEDIA CLOUDINARY CLEANUP ERROR]",
          cleanupError
        );
      }

      throw error;
    }
  },

  getMediaAssets: async (req: Request, res: Response) => {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        403,
        "Tenant information is missing.",
        "TENANT_NOT_ASSIGNED"
      );
    }

    const result = await mediaService.getMediaAssets(
      tenantId,
      {
        search:
          typeof req.query.search === "string"
            ? req.query.search
            : undefined,
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 20,
      }
    );

    return res.status(200).json(
      new ApiResponse(
        "Media assets retrieved successfully.",
        result.items,
        result.pagination
      )
    );
  },

  getMediaAssetById: async (req: Request, res: Response) => {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        403,
        "Tenant information is missing.",
        "TENANT_NOT_ASSIGNED"
      );
    }

    const media = await mediaService.getMediaAssetById(
      tenantId,
      Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    );

    return res.status(200).json(
      new ApiResponse(
        "Media asset retrieved successfully.",
        media
      )
    );
  },

  updateMediaAltText: async (req: Request, res: Response) => {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        403,
        "Tenant information is missing.",
        "TENANT_NOT_ASSIGNED"
      );
    }

    const altText =
      typeof req.body?.altText === "string"
        ? req.body.altText.trim()
        : null;

    if (altText && altText.length > 500) {
      throw new ApiError(
        400,
        "Alt text cannot exceed 500 characters.",
        "INVALID_ALT_TEXT"
      );
    }

    const media = await mediaService.updateMediaAltText(
      tenantId,
      Array.isArray(req.params.id) ? req.params.id[0] : req.params.id,
      altText
    );

    return res.status(200).json(
      new ApiResponse(
        "Media alt text updated successfully.",
        media
      )
    );
  },

  deleteMediaAsset: async (req: Request, res: Response) => {
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new ApiError(
        403,
        "Tenant information is missing.",
        "TENANT_NOT_ASSIGNED"
      );
    }

    // Service checks banner/content-page references first.
    const media = await mediaService.deleteMediaAsset(
      tenantId,
      Array.isArray(req.params.id) ? req.params.id[0] : req.params.id
    );

    try {
      const cloudinaryResult =
        await cloudinary.uploader.destroy(
          media.public_id,
          {
            resource_type: media.resource_type || "image",
          }
        );

      if (
        cloudinaryResult.result !== "ok" &&
        cloudinaryResult.result !== "not found"
      ) {
        console.error(
          "[MEDIA CLOUDINARY DELETE WARNING]",
          cloudinaryResult
        );
      }
    } catch (error) {
      // Database record is already deleted; log cleanup failure.
      console.error(
        "[MEDIA CLOUDINARY DELETE ERROR]",
        error
      );
    }

    return res.status(200).json(
      new ApiResponse(
        "Media asset deleted successfully.",
        { id: media.id }
      )
    );
  },
};
