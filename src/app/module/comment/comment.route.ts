import { Role } from "@prisma/client";
import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkAuth } from "../../middleware/checkAuth";
import { publicWriteLimiter } from "../../middleware/rateLimiter";
import { validateRequest } from "../../middleware/validateRequest";
import { commentController } from "./comment.controller";
import { commentValidation } from "./comment.validation";

const router = Router();

router.get("/", cacheControl(15, 60), commentController.getComments);
router.post(
    "/",
    publicWriteLimiter,
    checkAuth(Role.user, Role.admin),
    validateRequest(commentValidation.createComment),
    commentController.createComment
);
router.delete(
    "/:id",
    checkAuth(Role.user, Role.admin),
    commentController.deleteComment
);

export const commentRoutes = router;
