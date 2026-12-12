import { Role } from "@prisma/client";
import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkAuth } from "../../middleware/checkAuth";
import { uploadSettingsMedia } from "../../utils/multer";
import { settingsController } from "./settings.controller";

const router = Router();

router.get("/", cacheControl(60, 300), settingsController.getSettings);
router.put(
    "/",
    checkAuth(Role.admin),
    uploadSettingsMedia.fields([
        { name: "logoImage", maxCount: 1 },
        { name: "favicon", maxCount: 1 },
    ]),
    settingsController.updateSettings
);

export const settingsRoutes = router;
