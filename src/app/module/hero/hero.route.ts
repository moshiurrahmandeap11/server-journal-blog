import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkPermission } from "../../middleware/checkAuth";
import { uploadMedia } from "../../utils/multer";
import { heroController } from "./hero.controller";

const router = Router();

router.get("/", cacheControl(60, 300), heroController.getHeroImages);
router.post(
    "/:slot",
    checkPermission("hero.manage"),
    uploadMedia.fields([
        { name: "media", maxCount: 10 },
        { name: "images", maxCount: 10 },
    ]),
    heroController.uploadHeroImages
);
router.delete("/:id", checkPermission("hero.manage"), heroController.deleteHeroImage);

export const heroRoutes = router;
