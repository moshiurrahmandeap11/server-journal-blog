import { Role } from "@prisma/client";
import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { uploadImage } from "../../utils/multer";
import { heroController } from "./hero.controller";

const router = Router();

router.get("/", heroController.getHeroImages);
router.post(
    "/:slot",
    checkAuth(Role.admin),
    uploadImage.array("images", 10),
    heroController.uploadHeroImages
);
router.delete("/:id", checkAuth(Role.admin), heroController.deleteHeroImage);

export const heroRoutes = router;
