import { Role } from "@prisma/client";
import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { uploadImage } from "../../utils/multer";
import { settingsController } from "./settings.controller";

const router = Router();

router.get("/", settingsController.getSettings);
router.put(
    "/",
    checkAuth(Role.admin),
    uploadImage.single("logoImage"),
    settingsController.updateSettings
);

export const settingsRoutes = router;
