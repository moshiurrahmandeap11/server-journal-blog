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
    "image/svg+xml",
];

const ALLOWED_VIDEO_TYPES = [
    "video/mp4",
    "video/webm",
    "video/quicktime",
];

const ALLOWED_ICO_TYPES = [
    "image/x-icon",
    "image/vnd.microsoft.icon",
    "image/ico",
    "application/ico",
    "application/octet-stream",
    "",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB (Cloudinary free plan video ceiling)
const MAX_PDF_SIZE = 4 * 1024 * 1024; // 4MB (safe for Vercel & fast CV upload)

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

const videoFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    if (ALLOWED_VIDEO_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new AppError(
                status.BAD_REQUEST,
                "Only MP4, WebM, and MOV videos are allowed"
            )
        );
    }
};

const mediaFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    if (
        ALLOWED_IMAGE_TYPES.includes(file.mimetype) ||
        ALLOWED_VIDEO_TYPES.includes(file.mimetype)
    ) {
        cb(null, true);
    } else {
        cb(
            new AppError(
                status.BAD_REQUEST,
                "Only supported image or video files are allowed"
            )
        );
    }
};

export const uploadImage = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_SIZE },
    fileFilter: imageFileFilter,
});

export const uploadVideo = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VIDEO_SIZE },
    fileFilter: videoFileFilter,
});

const settingsMediaFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    if (file.fieldname === "favicon") {
        const isIcoName = file.originalname.toLowerCase().endsWith(".ico");
        if (isIcoName && ALLOWED_ICO_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(
                new AppError(
                    status.BAD_REQUEST,
                    "Only .ico format is supported for favicon"
                )
            );
        }
        return;
    }

    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new AppError(
                status.BAD_REQUEST,
                "Only JPEG, PNG, WebP, GIF, and SVG images are allowed"
            )
        );
    }
};

export const uploadMedia = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_VIDEO_SIZE },
    fileFilter: mediaFileFilter,
});

export const uploadSettingsMedia = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_SIZE },
    fileFilter: settingsMediaFileFilter,
});

const pdfFileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    const isPdfMime = file.mimetype === "application/pdf";
    const isPdfName = file.originalname.toLowerCase().endsWith(".pdf");
    if (isPdfMime && isPdfName) {
        cb(null, true);
    } else {
        cb(new AppError(status.BAD_REQUEST, "Only PDF files are allowed for CV upload"));
    }
};

export const uploadPdf = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PDF_SIZE },
    fileFilter: pdfFileFilter,
});
