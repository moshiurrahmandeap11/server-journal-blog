import { Router } from "express";
import { checkPermission } from "../../middleware/checkAuth";
import { publicWriteLimiter } from "../../middleware/rateLimiter";
import { validateRequest } from "../../middleware/validateRequest";
import { newsletterController } from "./newsletter.controller";
import { newsletterValidation } from "./newsletter.validation";

const router = Router();

router.post(
    "/subscribe",
    publicWriteLimiter,
    validateRequest(newsletterValidation.subscribe),
    newsletterController.subscribe
);
router.get("/subscribers", checkPermission("newsletter.manage"), newsletterController.listSubscribers);
router.delete("/subscribers/:id", checkPermission("newsletter.manage"), newsletterController.removeSubscriber);

export const newsletterRoutes = router;
