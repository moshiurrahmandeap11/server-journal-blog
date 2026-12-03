import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { uploadImage } from "../../utils/multer";
import { authController } from "./auth.controller";
import { authValidation } from "./auth.validation";

const router = Router();

router.post("/register", validateRequest(authValidation.register), authController.registerUser);
router.post("/login", validateRequest(authValidation.login), authController.loginUser);
router.get("/me", checkAuth(), authController.getMe);
router.post("/refresh-token", authController.refreshToken);
router.post("/logout", authController.logoutUser);
router.get("/sessions", checkAuth(), authController.getMySessions);
router.post("/change-password", checkAuth(), validateRequest(authValidation.changePassword), authController.changePassword);
router.patch("/avatar", checkAuth(), uploadImage.single("avatar"), authController.updateAvatar);
router.delete("/avatar", checkAuth(), authController.removeAvatar);

export const authRoutes = router;
