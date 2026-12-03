import { Role } from "@prisma/client";
import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { uploadImage, uploadMedia } from "../../utils/multer";
import { journalController } from "./journal.controller";
import { journalValidation } from "./journal.validation";

const articleRouter = Router();
articleRouter.get("/", journalController.getArticles);
articleRouter.get("/:slug", journalController.getArticleBySlug);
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

