import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { uploadImage } from "../../utils/multer";
import { authController } from "./auth.controller";
import { authValidation } from "./auth.validation";

const router = Router();

router.post("/register", validateRequest(authValidation.register), authController.registerUser);
router.post("/login", validateRequest(authValidation.login), authController.loginUser);
