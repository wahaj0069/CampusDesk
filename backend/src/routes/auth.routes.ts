import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
    register,
    login,
    getProfile,
    updateProfile
} from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many attempts. Please try again later."
    }
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);

router.get("/profile", authenticate, getProfile);
router.patch("/profile", authenticate, updateProfile);

export default router;