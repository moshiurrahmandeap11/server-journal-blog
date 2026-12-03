import { Router } from "express";
import { authRoutes } from "../module/auth/auth.route";
import { heroRoutes } from "../module/hero/hero.route";
import { commentRoutes } from "../module/comment/comment.route";
import {
    articleRoutes,
    bioRoutes,
    photoRoutes,
    videoRoutes,
} from "../module/journal/journal.route";
import { newsletterRoutes } from "../module/newsletter/newsletter.route";
import { settingsRoutes } from "../module/settings/settings.route";
import { translateRoutes } from "../module/translate/translate.route";

const router = Router();

router.use("/auth", authRoutes);
router.use("/hero", heroRoutes);

export const IndexRoutes = router;
