import { Role } from "@prisma/client";
import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { newsletterController } from "./newsletter.controller";
import { newsletterValidation } from "./newsletter.validation";

const router = Router();

router.post(
    "/subscribe",
    validateRequest(newsletterValidation.subscribe),
    newsletterController.subscribe
);
router.get("/subscribers", checkAuth(Role.admin), newsletterController.listSubscribers);
router.delete("/subscribers/:id", checkAuth(Role.admin), newsletterController.removeSubscriber);

export const newsletterRoutes = router;
