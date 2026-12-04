import { Router } from "express";
import {
    authenticate,
    authorize
} from "../middleware/auth.middleware";
import {
    getUsers,
    getTechnicians,
    getUserById,
    createUser,
    updateUser,
    deleteUser
} from "../controllers/user.controller";

const router = Router();

router.use(authenticate);

router.get(
    "/technicians",
    authorize("admin", "technician"),
    getTechnicians
);

router.get(
    "/",
    authorize("admin"),
    getUsers
);

router.post(
    "/",
    authorize("admin"),
    createUser
);

router.get(
    "/:id",
    authorize("admin"),
    getUserById
);

router.patch(
    "/:id",
    authorize("admin"),
    updateUser
);

router.delete(
    "/:id",
    authorize("admin"),
    deleteUser
);

export default router;