import { Role } from "@prisma/client";
import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { uploadImage, uploadMedia } from "../../utils/multer";
import { journalController } from "./journal.controller";
import { journalValidation } from "./journal.validation";

const articleRouter = Router();
articleRouter.get("/", cacheControl(60, 300), journalController.getArticles);
articleRouter.get("/:slug", cacheControl(60, 300), journalController.getArticleBySlug);
articleRouter.post(
    "/",
    checkAuth(Role.admin),
    uploadImage.fields([
        { name: "thumbnail", maxCount: 1 },
        { name: "cover", maxCount: 1 },
        { name: "extraImages", maxCount: 10 },
    ]),
    journalController.createArticle
);
articleRouter.delete("/:id", checkAuth(Role.admin), journalController.deleteArticle);

const photoRouter = Router();
photoRouter.get("/", cacheControl(60, 300), journalController.getPhotos);
photoRouter.post("/", checkAuth(Role.admin), uploadImage.single("image"), journalController.createPhoto);
photoRouter.delete("/:id", checkAuth(Role.admin), journalController.deletePhoto);

const videoRouter = Router();
videoRouter.get("/", cacheControl(60, 300), journalController.getVideos);
videoRouter.get("/youtube-meta", checkAuth(Role.admin), journalController.getYouTubeMeta);
videoRouter.post(
    "/",
    checkAuth(Role.admin),
    uploadMedia.fields([
        { name: "video", maxCount: 1 },
        { name: "thumbnail", maxCount: 1 },
    ]),
    journalController.createVideo
);
videoRouter.delete("/:id", checkAuth(Role.admin), journalController.deleteVideo);

const bioRouter = Router();
bioRouter.get("/", cacheControl(60, 300), journalController.getBio);
bioRouter.put("/", checkAuth(Role.admin), validateRequest(journalValidation.updateBio), journalController.updateBio);
bioRouter.put("/intro-video", checkAuth(Role.admin), uploadMedia.single("video"), journalController.uploadBioIntroVideo);
bioRouter.delete("/intro-video", checkAuth(Role.admin), journalController.deleteBioIntroVideo);

export const articleRoutes = articleRouter;
export const photoRoutes = photoRouter;
export const videoRoutes = videoRouter;
export const bioRoutes = bioRouter;
