import { Role } from "@prisma/client";
import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { translateLimiter } from "../../middleware/rateLimiter";
import { validateRequest } from "../../middleware/validateRequest";
import { translateController } from "./translate.controller";
import { translateValidation } from "./translate.validation";

const router = Router();

router.post(
    "/",
    translateLimiter,
    checkAuth(Role.admin),
    validateRequest(translateValidation.translateText),
    translateController.translateText
);

export const translateRoutes = router;
