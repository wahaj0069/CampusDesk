import { Router } from "express";
import {
    authenticate,
    authorize
} from "../middleware/auth.middleware";
import {
    getCategories,
    createCategory,
    updateCategory
} from "../controllers/category.controller";

const router = Router();

router.use(authenticate);

router.get("/", getCategories);

router.post(
    "/",
    authorize("admin"),
    createCategory
);

router.patch(
    "/:id",
    authorize("admin"),
    updateCategory
);

export default router;