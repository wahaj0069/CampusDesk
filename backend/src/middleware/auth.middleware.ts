import { Request, Response, NextFunction } from "express";
import User, { IUser } from "../models/user.model";
import { verifyToken } from "../utils/token";

type UserRole = IUser["role"];

declare global {
    namespace Express {
        interface Request {
            authUser?: {
                id: string;
                role: UserRole;
            };
        }
    }
}

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    const header = req.headers.authorization;
    const match = header?.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        res.status(401).json({
            message: "Authentication required"
        });
        return;
    }

    let userId: string;

    try {
        userId = verifyToken(match[1]);
    } catch {
        res.status(401).json({
            message: "Invalid or expired token"
        });
        return;
    }

    try {
        const user = await User.findById(userId)
            .select("role isActive");

        if (!user || !user.isActive) {
            res.status(401).json({
                message: "Account unavailable"
            });
            return;
        }

        req.authUser = {
            id: user.id,
            role: user.role
        };

        next();
    } catch (error) {
        next(error);
    }
}

export function authorize(...roles: UserRole[]) {
    return (
        req: Request,
        res: Response,
        next: NextFunction
    ): void => {
        if (!req.authUser) {
            res.status(401).json({
                message: "Authentication required"
            });
            return;
        }

        if (!roles.includes(req.authUser.role)) {
            res.status(403).json({
                message: "Access denied"
            });
            return;
        }

        next();
    };
}