
import type { Request, Response } from "express";
import type {
  UploadApiErrorResponse,
  UploadApiResponse,
} from "cloudinary";

import cloudinary from "../../../config/cloudinary.js";
import { ApiError } from "../../../utils/ApiError.js";
import { ApiResponse } from "../../../utils/ApiResponse.js";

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

function getCloudinaryErrorDetails(error: unknown) {
  if (typeof error !== "object" || error === null) {
    return {
      message: String(error),
      http_code: undefined,
      name: "UnknownError",
    };
  }

  const details = error as {
    message?: string;
    http_code?: number;
    name?: string;
  };

  return {
    message: details.message ?? "Unknown Cloudinary error",
    http_code: details.http_code,
    name: details.name ?? "CloudinaryError",
  };
}

export const productsUploadController = {
  uploadImage: async (req: Request, res: Response) => {
    const file = req.file;
    const tenantId = req.currentUser?.tenantId;

    // 1. Validate tenant
    if (!tenantId) {
      throw new ApiError(
        403,
        "Tenant information is missing.",
        "TENANT_NOT_ASSIGNED"
      );
    }

    // 2. Validate uploaded file
    if (!file) {
      throw new ApiError(
        400,
        "Please select a product image.",
        "IMAGE_REQUIRED"
      );
    }

    // 3. Validate actual image content
    if (!isValidImageSignature(file.buffer, file.mimetype)) {
      throw new ApiError(
        400,
        "Invalid image file. Upload a valid JPG, PNG or WebP image.",
        "INVALID_IMAGE_CONTENT"
      );
    }

    // 4. Prepare tenant-specific Cloudinary folder
    const baseFolder =
      process.env.CLOUDINARY_FOLDER ||
      "fortuna-connecthub/products";

    const folder =
      `${baseFolder.replace(/\/+$/, "")}/${tenantId}`;

    // 5. Upload image to Cloudinary
    const result = await new Promise<UploadApiResponse>(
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
            uploaded?: UploadApiResponse
          ) => {
            if (error) {
              reject(error);
              return;
            }

            if (!uploaded) {
              reject(
                new Error(
                  "Cloudinary returned an empty response."
                )
              );
              return;
            }

            resolve(uploaded);
          }
        );

        // Handle upload stream errors
        stream.on("error", (error: Error) => {
          reject(error);
        });

        // Send image buffer to Cloudinary
        stream.end(file.buffer);
      }
       ).catch((error: unknown) => {
  const err = error as any;

  console.error("[CLOUDINARY RAW ERROR]", {
    message: err?.message,
    http_code: err?.http_code,
    name: err?.name,
    response: err?.response,
    headers: err?.response?.headers,
    body: err?.response?.body,
    error: err?.error,
  });

  throw new ApiError(
    502,
    "Unable to upload image to Cloudinary. Please try again.",
    "CLOUDINARY_UPLOAD_FAILED"
  );
});

    // 6. Return successful upload response
    return res.status(201).json(
      new ApiResponse(
        "Product image uploaded successfully",
        {
          imageUrl: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
          size: result.bytes,
        }
      )
    );
  },
};


