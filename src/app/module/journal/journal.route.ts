import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkPermission } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { uploadImage, uploadMedia } from "../../utils/multer";
import { journalController } from "./journal.controller";
import { journalValidation } from "./journal.validation";

const articleRouter = Router();
articleRouter.get("/", cacheControl(60, 300), journalController.getArticles);
articleRouter.get("/:slug", cacheControl(60, 300), journalController.getArticleBySlug);
articleRouter.post(
    "/",
    checkPermission("articles.manage"),
    uploadImage.fields([
        { name: "thumbnail", maxCount: 1 },
        { name: "cover", maxCount: 1 },
        { name: "extraImages", maxCount: 10 },
    ]),
    journalController.createArticle
);
articleRouter.patch(
    "/:id",
    checkPermission("articles.manage"),
    uploadImage.fields([
        { name: "thumbnail", maxCount: 1 },
        { name: "cover", maxCount: 1 },
        { name: "extraImages", maxCount: 10 },
    ]),
    journalController.updateArticle
);
articleRouter.delete("/:id", checkPermission("articles.manage"), journalController.deleteArticle);

const photoRouter = Router();
photoRouter.get("/", cacheControl(60, 300), journalController.getPhotos);
photoRouter.post("/", checkPermission("photos.manage"), uploadImage.single("image"), journalController.createPhoto);
photoRouter.patch("/:id", checkPermission("photos.manage"), uploadImage.single("image"), journalController.updatePhoto);
photoRouter.delete("/:id", checkPermission("photos.manage"), journalController.deletePhoto);

const videoRouter = Router();
videoRouter.get("/", cacheControl(60, 300), journalController.getVideos);
videoRouter.get("/youtube-meta", checkPermission("videos.manage"), journalController.getYouTubeMeta);
videoRouter.post(
    "/",
    checkPermission("videos.manage"),
    uploadMedia.fields([
        { name: "video", maxCount: 1 },
        { name: "thumbnail", maxCount: 1 },
    ]),
    journalController.createVideo
);
videoRouter.patch(
    "/:id",
    checkPermission("videos.manage"),
    uploadMedia.fields([
        { name: "video", maxCount: 1 },
        { name: "thumbnail", maxCount: 1 },
    ]),
    journalController.updateVideo
);
videoRouter.delete("/:id", checkPermission("videos.manage"), journalController.deleteVideo);

const bioRouter = Router();
bioRouter.get("/", cacheControl(60, 300), journalController.getBio);
bioRouter.put("/", checkPermission("bio.manage"), validateRequest(journalValidation.updateBio), journalController.updateBio);
bioRouter.put("/intro-video", checkPermission("bio.manage"), uploadMedia.single("video"), journalController.uploadBioIntroVideo);
bioRouter.delete("/intro-video", checkPermission("bio.manage"), journalController.deleteBioIntroVideo);

export const articleRoutes = articleRouter;
export const photoRoutes = photoRouter;
export const videoRoutes = videoRouter;
export const bioRoutes = bioRouter;
