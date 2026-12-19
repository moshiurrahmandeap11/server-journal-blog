import { Router } from "express";
import { checkPermission } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { rbacController } from "./rbac.controller";
import { rbacValidation } from "./rbac.validation";

const router = Router();

router.get("/permissions", checkPermission("rbac.manage"), rbacController.getPermissions);

router.get("/roles", checkPermission("rbac.manage"), rbacController.getRoles);
router.post(
    "/roles",
    checkPermission("rbac.manage"),
    validateRequest(rbacValidation.createRole),
    rbacController.createRole
);
router.patch(
    "/roles/:id",
    checkPermission("rbac.manage"),
    validateRequest(rbacValidation.updateRole),
    rbacController.updateRole
);
router.delete("/roles/:id", checkPermission("rbac.manage"), rbacController.deleteRole);

router.get("/users", checkPermission("rbac.manage"), rbacController.getUsers);
router.patch(
    "/users/:id/role",
    checkPermission("rbac.manage"),
    validateRequest(rbacValidation.assignUserRole),
    rbacController.assignUserRole
);

export const rbacRoutes = router;
