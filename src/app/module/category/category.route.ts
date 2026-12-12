import { Role } from "@prisma/client";
import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { categoryController } from "./category.controller";
import { categoryValidation } from "./category.validation";

const router = Router();

router.get("/", cacheControl(60, 300), categoryController.getCategories);
router.post(
    "/",
    checkAuth(Role.admin),
    validateRequest(categoryValidation.createCategory),
    categoryController.createCategory
);
router.patch(
    "/:id",
    checkAuth(Role.admin),
    validateRequest(categoryValidation.updateCategory),
    categoryController.updateCategory
);
router.delete("/:id", checkAuth(Role.admin), categoryController.deleteCategory);

export const categoryRoutes = router;
