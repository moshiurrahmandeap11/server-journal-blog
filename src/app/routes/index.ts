import { Router } from "express";
import { authRoutes } from "../module/auth/auth.route";
import { heroRoutes } from "../module/hero/hero.route";

const router = Router();

router.use("/auth", authRoutes);
router.use("/hero", heroRoutes);

export const IndexRoutes = router;
