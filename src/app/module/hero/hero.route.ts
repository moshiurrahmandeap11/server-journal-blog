import { Role } from "@prisma/client";
import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkAuth } from "../../middleware/checkAuth";
import { uploadMedia } from "../../utils/multer";
import { heroController } from "./hero.controller";

const router = Router();

router.get("/", cacheControl(60, 300), heroController.getHeroImages);
router.post(
    "/:slot",
    checkAuth(Role.admin),
    uploadMedia.fields([
        { name: "media", maxCount: 10 },
        { name: "images", maxCount: 10 },
    ]),
    heroController.uploadHeroImages
);
router.delete("/:id", checkAuth(Role.admin), heroController.deleteHeroImage);

export const heroRoutes = router;
