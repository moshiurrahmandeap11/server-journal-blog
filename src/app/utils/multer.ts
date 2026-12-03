import { Request } from "express";
import status from "http-status";
import multer, { FileFilterCallback } from "multer";
import AppError from "../errorHelpers/AppError";

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

const imageFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new AppError(
                status.BAD_REQUEST,
                "Only JPEG, PNG, WebP, and GIF images are allowed"
            )
        );
    }
};

export const uploadImage = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_SIZE },
    fileFilter: imageFileFilter,
});
