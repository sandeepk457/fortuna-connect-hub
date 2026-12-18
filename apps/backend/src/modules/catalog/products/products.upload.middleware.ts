
import multer from "multer";
import { ApiError } from "../../../utils/ApiError.js";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const productImageUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(
        new ApiError(
          400,
          "Only JPG, PNG and WebP images are allowed.",
          "INVALID_IMAGE_TYPE"
        )
      );
    }

    callback(null, true);
  },
});
