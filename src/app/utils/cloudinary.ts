import { UploadApiResponse } from "cloudinary";
import { cloudinary } from "../config/cloudinary";

export type CloudinaryResourceType = "image" | "video" | "raw" | "auto";

const uploadBufferToCloudinary = (
    buffer: Buffer,
    folder: string,
    resourceType: CloudinaryResourceType = "auto",
    options?: { mimetype?: string; publicId?: string }
): Promise<UploadApiResponse> => {
    const mimetype = options?.mimetype;
    const shouldConvertToWebp =
        resourceType === "image" &&
        Boolean(mimetype) &&
        mimetype !== "image/webp" &&
        mimetype !== "image/gif" &&
        mimetype !== "image/svg+xml" &&
        !mimetype?.includes("ico");

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: `journal_blog/${folder}`,
                resource_type: resourceType,
                ...(options?.publicId ? { public_id: options.publicId } : {}),
                ...(shouldConvertToWebp ? { format: "webp" } : {}),
            },
            (error, result) => {
                if (error || !result) {
                    return reject(error ?? new Error("Cloudinary upload failed"));
                }
                resolve(result);
            }
        );
        stream.end(buffer);
    });
};

const deleteFromCloudinary = async (
    publicId: string,
    resourceType: "image" | "video" | "raw" = "image"
) => {
    return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
};

const extractPublicIdFromUrl = (url: string): string | null => {
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
    return match ? match[1] : null;
};

export const cloudinaryUtils = {
    uploadBufferToCloudinary,
    deleteFromCloudinary,
    extractPublicIdFromUrl,
};
