import { Router } from "express";
import { checkPermission } from "../../middleware/checkAuth";
import { translateLimiter } from "../../middleware/rateLimiter";
import { validateRequest } from "../../middleware/validateRequest";
import { translateController } from "./translate.controller";
import { translateValidation } from "./translate.validation";

const router = Router();

router.post(
    "/",
    translateLimiter,
    checkPermission("translate.use"),
    validateRequest(translateValidation.translateText),
    translateController.translateText
);

export const translateRoutes = router;
