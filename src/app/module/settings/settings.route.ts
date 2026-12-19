import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkPermission } from "../../middleware/checkAuth";
import { uploadSettingsMedia } from "../../utils/multer";
import { settingsController } from "./settings.controller";

const router = Router();

router.get("/", cacheControl(60, 300), settingsController.getSettings);
router.put(
    "/",
    checkPermission("settings.manage"),
    uploadSettingsMedia.fields([
        { name: "logoImage", maxCount: 1 },
        { name: "favicon", maxCount: 1 },
    ]),
    settingsController.updateSettings
);

export const settingsRoutes = router;
