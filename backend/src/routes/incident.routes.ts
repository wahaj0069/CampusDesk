import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import {
    create,
    getAll,
    getById,
    update,
    getHistory
} from "../controllers/incident.controller";

const router = Router();

router.use(authenticate);

router.post("/", create);
router.get("/", getAll);
router.get("/:id/history", getHistory);
router.get("/:id", getById);
router.patch("/:id", update);

export default router;