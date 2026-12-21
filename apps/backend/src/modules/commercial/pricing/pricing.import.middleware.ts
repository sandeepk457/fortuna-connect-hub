
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { ApiError } from "../../../utils/ApiError.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = [".csv", ".xlsx"];

const ALLOWED_MIME_TYPES = [
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/octet-stream",
];

const storage = multer.memoryStorage();

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return callback(
      new ApiError(
        400,
        "Only CSV and XLSX files are allowed",
        "INVALID_IMPORT_FILE_TYPE"
      )
    );
  }

  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return callback(
      new ApiError(
        400,
        "Unsupported file format",
        "INVALID_IMPORT_MIME_TYPE"
      )
    );
  }

  callback(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 10,
  },
  fileFilter,
});

export const pricingImportUpload = {
  single(fieldName = "file") {
    return upload.single(fieldName);
  },
};
