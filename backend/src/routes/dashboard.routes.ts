import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { getStatistics } from "../controllers/dashboard.controller";

const router = Router();

router.use(authenticate);

router.get("/", getStatistics);

export default router;