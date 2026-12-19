import { Role } from "@prisma/client";
import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkAuth, checkPermission } from "../../middleware/checkAuth";
import { publicWriteLimiter } from "../../middleware/rateLimiter";
import { validateRequest } from "../../middleware/validateRequest";
import { uploadImage, uploadPdf } from "../../utils/multer";
import { teamController } from "./team.controller";
import { teamValidation } from "./team.validation";

const router = Router();

router.get("/members", cacheControl(60, 300), teamController.getTeamMembers);
router.post(
    "/members",
    checkPermission("team.manage"),
    uploadImage.single("image"),
    teamController.createTeamMember
);
router.delete("/members/:id", checkPermission("team.manage"), teamController.deleteTeamMember);

router.post(
    "/apply",
    publicWriteLimiter,
    checkAuth(Role.user, Role.admin),
    uploadPdf.single("cv"),
    teamController.applyForTeam
);
router.get(
    "/my-applications",
    checkAuth(Role.user, Role.admin),
    teamController.getMyApplications
);

router.get("/applications", checkPermission("applications.manage"), teamController.getApplications);
router.get(
    "/applications/:id/cv",
    checkAuth(Role.user, Role.admin),
    teamController.getApplicationCv
);
router.patch(
    "/applications/:id/status",
    checkPermission("applications.manage"),
    validateRequest(teamValidation.updateApplicationStatus),
    teamController.updateApplicationStatus
);
router.delete(
    "/applications/:id",
    checkPermission("applications.manage"),
    teamController.deleteApplication
);

export const teamRoutes = router;
