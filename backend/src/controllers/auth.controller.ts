import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import User from "../models/user.model";
import { generateToken } from "../utils/token";
import {
    registerSchema,
    loginSchema,
    profileSchema
} from "../validators/auth.validator";

export async function register(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = registerSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid registration details",
                errors: result.error.issues
            });
            return;
        }

        const { fullName, email, password, department, phone } =
            result.data;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            res.status(409).json({
                message: "An account with this email already exists"
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            fullName,
            email,
            password: hashedPassword,
            department,
            phone,
            role: "user"
        });

        res.status(201).json({
            message: "Account created successfully",
            token: generateToken(user.id),
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                department: user.department,
                phone: user.phone
            }
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        ) {
            res.status(409).json({
                message: "An account with this email already exists"
            });
            return;
        }

        next(error);
    }
}

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = loginSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid login details",
                errors: result.error.issues
            });
            return;
        }

        const { email, password } = result.data;

        if (Buffer.byteLength(password, "utf8") > 72) {
            res.status(401).json({
                message: "Invalid email or password"
            });
            return;
        }

        const user = await User.findOne({ email })
            .select("+password");

        if (!user || !user.isActive) {
            res.status(401).json({
                message: "Invalid email or password"
            });
            return;
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            res.status(401).json({
                message: "Invalid email or password"
            });
            return;
        }

        res.status(200).json({
            message: "Login successful",
            token: generateToken(user.id),
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                department: user.department,
                phone: user.phone
            }
        });
    } catch (error) {
        next(error);
    }
}

export async function getProfile(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        if (!req.authUser) {
            res.status(401).json({
                message: "Authentication required"
            });
            return;
        }

        const user = await User.findById(req.authUser.id)
            .select("-password");

        if (!user) {
            res.status(404).json({
                message: "User not found"
            });
            return;
        }

        res.status(200).json({ user });
    } catch (error) {
        next(error);
    }
}

export async function updateProfile(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        if (!req.authUser) {
            res.status(401).json({
                message: "Authentication required"
            });
            return;
        }

        const result = profileSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid profile details",
                errors: result.error.issues
            });
            return;
        }

        const user = await User.findByIdAndUpdate(
            req.authUser.id,
            { $set: result.data },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            res.status(404).json({
                message: "User not found"
            });
            return;
        }

        res.status(200).json({
            message: "Profile updated successfully",
            user
        });
    } catch (error) {
        next(error);
    }
}