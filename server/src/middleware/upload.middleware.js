import multer from "multer";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "../utils/ApiError.js";
import {
  MAX_PRODUCT_IMAGE_BYTES,
  MAX_VERIFICATION_DOC_BYTES,
} from "../utils/storageAdapter.js";

const verificationMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_VERIFICATION_DOC_BYTES,
    files: 1,
  },
});

const productImageMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PRODUCT_IMAGE_BYTES,
    files: 5,
  },
});

function handleMulterInvocation(middlewareFn, maxMbLabel) {
  return (req, res, next) => {
    middlewareFn(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            new ApiError(
              HTTP_STATUS.BAD_REQUEST,
              `Uploaded file exceeds the maximum allowed size of ${maxMbLabel}.`
            )
          );
        }
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
          return next(
            new ApiError(
              HTTP_STATUS.BAD_REQUEST,
              "Too many files or invalid upload field name (up to 5 product images allowed)."
            )
          );
        }
        return next(new ApiError(HTTP_STATUS.BAD_REQUEST, `File upload error: ${err.message}`));
      }
      if (err) {
        return next(err);
      }
      return next();
    });
  };
}

export const uploadVerificationDocMiddleware = handleMulterInvocation(
  verificationMulter.single("document"),
  `${MAX_VERIFICATION_DOC_BYTES / (1024 * 1024)} MB`
);

export const uploadProductImagesMiddleware = handleMulterInvocation(
  productImageMulter.array("images", 5),
  `${MAX_PRODUCT_IMAGE_BYTES / (1024 * 1024)} MB`
);
