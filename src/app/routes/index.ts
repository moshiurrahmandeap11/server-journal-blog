import { Router } from "express";
import { authRoutes } from "../module/auth/auth.route";
import { categoryRoutes } from "../module/category/category.route";
import { heroRoutes } from "../module/hero/hero.route";
import { commentRoutes } from "../module/comment/comment.route";
import {
    articleRoutes,
    bioRoutes,
    photoRoutes,
    videoRoutes,
} from "../module/journal/journal.route";
import { newsletterRoutes } from "../module/newsletter/newsletter.route";
import { rbacRoutes } from "../module/rbac/rbac.route";
import { settingsRoutes } from "../module/settings/settings.route";
import { teamRoutes } from "../module/team/team.route";
import { translateRoutes } from "../module/translate/translate.route";

const router = Router();

router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/hero", heroRoutes);
router.use("/articles", articleRoutes);
router.use("/photos", photoRoutes);
router.use("/videos", videoRoutes);
router.use("/bio", bioRoutes);
router.use("/translate", translateRoutes);
router.use("/settings", settingsRoutes);
router.use("/newsletter", newsletterRoutes);
router.use("/comments", commentRoutes);
router.use("/team", teamRoutes);
router.use("/rbac", rbacRoutes);

export const IndexRoutes = router;
