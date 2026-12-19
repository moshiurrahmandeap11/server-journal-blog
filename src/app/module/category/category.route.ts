import { Router } from "express";
import { cacheControl } from "../../middleware/cacheControl";
import { checkPermission } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { categoryController } from "./category.controller";
import { categoryValidation } from "./category.validation";

const router = Router();

router.get("/", cacheControl(60, 300), categoryController.getCategories);
router.post(
    "/",
    checkPermission("categories.manage"),
    validateRequest(categoryValidation.createCategory),
    categoryController.createCategory
);
router.patch(
    "/:id",
    checkPermission("categories.manage"),
    validateRequest(categoryValidation.updateCategory),
    categoryController.updateCategory
);
router.delete("/:id", checkPermission("categories.manage"), categoryController.deleteCategory);

export const categoryRoutes = router;
