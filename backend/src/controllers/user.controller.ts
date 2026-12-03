import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import User, { IUser } from "../models/user.model";
import Incident from "../models/incident.model";
import Notification from "../models/notification.model";
import {
    userQuerySchema,
    createUserSchema,
    updateUserSchema,
    userIdSchema
} from "../validators/user.validator";

let mutationQueue = Promise.resolve();

function manageUser<T>(
    operation: () => Promise<T>
): Promise<T> {
    const pending = mutationQueue.then(operation);

    mutationQueue = pending.then(
        () => undefined,
        () => undefined
    );

    return pending;
}

function isDuplicateEmail(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    );
}

export async function getUsers(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = userQuerySchema.safeParse(req.query);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid user search parameters",
                errors: result.error.issues
            });
            return;
        }

        const { search, role, isActive, page, limit } = result.data;

        const filter: {
            role?: IUser["role"];
            isActive?: boolean;
            $or?: {
                fullName?: RegExp;
                email?: RegExp;
                department?: RegExp;
            }[];
        } = {};

        if (role) {
            filter.role = role;
        }

        if (isActive !== undefined) {
            filter.isActive = isActive;
        }

        if (search) {
            const escaped = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const pattern = new RegExp(escaped, "i");

            filter.$or = [
                { fullName: pattern },
                { email: pattern },
                { department: pattern }
            ];
        }

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            User.countDocuments(filter)
        ]);

        res.status(200).json({
            users,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
}

export async function getTechnicians(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const technicians = await User.find({
            role: "technician",
            isActive: true
        })
            .select("fullName department")
            .sort({ fullName: 1 })
            .lean();

        res.status(200).json({ technicians });
    } catch (error) {
        next(error);
    }
}

export async function getUserById(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const id = userIdSchema.safeParse(req.params.id);

        if (!id.success) {
            res.status(400).json({
                message: "Invalid user identifier"
            });
            return;
        }

        const user = await User.findById(id.data)
            .select("-password")
            .lean();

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

export async function createUser(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = createUserSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid account details",
                errors: result.error.issues
            });
            return;
        }

        const {
            fullName,
            email,
            password,
            role,
            department,
            phone,
            isActive
        } = result.data;

        const existing = await User.exists({ email });

        if (existing) {
            res.status(409).json({
                message: "An account with this email already exists"
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const account = await User.updateOne(
            { email },
            {
                $setOnInsert: {
                    fullName,
                    email,
                    password: hashedPassword,
                    role,
                    department: department || "",
                    phone: phone || "",
                    isActive
                }
            },
            {
                upsert: true,
                runValidators: true
            }
        );

        if (account.upsertedCount !== 1) {
            res.status(409).json({
                message: "An account with this email already exists"
            });
            return;
        }

        const user = await User.findById(account.upsertedId)
            .select("-password")
            .lean();

        res.status(201).json({
            message: "Account created successfully",
            user
        });
    } catch (error) {
        if (isDuplicateEmail(error)) {
            res.status(409).json({
                message: "An account with this email already exists"
            });
            return;
        }

        next(error);
    }
}

export async function updateUser(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const id = userIdSchema.safeParse(req.params.id);
        const result = updateUserSchema.safeParse(req.body);

        if (!id.success) {
            res.status(400).json({
                message: "Invalid user identifier"
            });
            return;
        }

        if (!result.success) {
            res.status(400).json({
                message: "Invalid user update",
                errors: result.error.issues
            });
            return;
        }

        await manageUser(async () => {
            const user = await User.findById(id.data);

            if (!user) {
                res.status(404).json({
                    message: "User not found"
                });
                return;
            }

            const {
                password,
                ...details
            } = result.data;

            const { role, isActive, email } = details;

            if (email && email !== user.email) {
                const existing = await User.exists({
                    email,
                    _id: { $ne: user._id }
                });

                if (existing) {
                    res.status(409).json({
                        message: "This email is already in use"
                    });
                    return;
                }
            }

            if (
                user.role === "admin" &&
                user.isActive &&
                (
                    (role !== undefined && role !== "admin") ||
                    isActive === false
                )
            ) {
                const administrators = await User.countDocuments({
                    role: "admin",
                    isActive: true
                });

                if (administrators <= 1) {
                    res.status(409).json({
                        message: "The last active administrator cannot be removed"
                    });
                    return;
                }
            }

            if (
                user.role === "technician" &&
                (
                    (role !== undefined && role !== "technician") ||
                    isActive === false
                )
            ) {
                const assignedIncidents = await Incident.countDocuments({
                    assignedTo: user._id,
                    status: {
                        $in: ["Open", "In Progress", "Resolved"]
                    }
                });

                if (assignedIncidents > 0) {
                    res.status(409).json({
                        message: "Reassign outstanding incidents before modifying this technician"
                    });
                    return;
                }
            }

            const changes = {
                ...details,
                ...(password !== undefined
                    ? { password: await bcrypt.hash(password, 12) }
                    : {})
            };

            const updated = await User.findByIdAndUpdate(
                id.data,
                { $set: changes },
                {
                    returnDocument: "after",
                    runValidators: true
                }
            ).select("-password");

            if (!updated) {
                res.status(404).json({
                    message: "User not found"
                });
                return;
            }

            res.status(200).json({
                message: "User updated successfully",
                user: {
                    id: updated.id,
                    fullName: updated.fullName,
                    email: updated.email,
                    department: updated.department,
                    phone: updated.phone,
                    role: updated.role,
                    isActive: updated.isActive
                }
            });
        });
    } catch (error) {
        if (isDuplicateEmail(error)) {
            res.status(409).json({
                message: "This email is already in use"
            });
            return;
        }

        next(error);
    }
}

export async function deleteUser(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const id = userIdSchema.safeParse(req.params.id);

        if (!id.success) {
            res.status(400).json({
                message: "Invalid user identifier"
            });
            return;
        }

        await manageUser(async () => {
            const user = await User.findById(id.data);

            if (!user) {
                res.status(404).json({
                    message: "User not found"
                });
                return;
            }

            if (user.role === "admin" && user.isActive) {
                const administrators = await User.countDocuments({
                    role: "admin",
                    isActive: true
                });

                if (administrators <= 1) {
                    res.status(409).json({
                        message: "The last active administrator cannot be deleted"
                    });
                    return;
                }
            }

            const relatedIncidents = await Incident.exists({
                $or: [
                    { reportedBy: user._id },
                    { assignedTo: user._id },
                    { "history.performedBy": user._id }
                ]
            });

            if (relatedIncidents) {
                res.status(409).json({
                    message: "This account is linked to incident records. Deactivate it instead."
                });
                return;
            }

            await User.deleteOne({
                _id: user._id
            });

            await Notification.deleteMany({
                recipient: user._id
            });

            res.status(200).json({
                message: "Account permanently deleted"
            });
        });
    } catch (error) {
        next(error);
    }
}