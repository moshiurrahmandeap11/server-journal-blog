import { UploadApiResponse } from "cloudinary";
import { cloudinary } from "../config/cloudinary";

export type CloudinaryResourceType = "image" | "video" | "auto";

const uploadBufferToCloudinary = (
    buffer: Buffer,
    folder: string,
    resourceType: CloudinaryResourceType = "auto"
): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: `journal_blog/${folder}`,
                resource_type: resourceType,
            },
            (error, result) => {
                if (error || !result) {
                    return reject(error ?? new Error("Cloudinary upload failed"));
                }
                resolve(result);
            }
        );
