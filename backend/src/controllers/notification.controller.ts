import { Request, Response, NextFunction } from "express";
import Notification from "../models/notification.model";

export async function getNotifications(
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

        const recipient = req.authUser.id;

        const [notifications, unreadCount] = await Promise.all([
            Notification.find({ recipient })
                .populate("incident", "ticketNumber title status")
                .sort({ createdAt: -1 })
                .limit(50)
                .lean(),

            Notification.countDocuments({
                recipient,
                readAt: null
            })
        ]);

        res.status(200).json({
            notifications,
            unreadCount
        });
    } catch (error) {
        next(error);
    }
}

export async function markAsRead(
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

        const id = req.params.id;

        if (
            typeof id !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(id)
        ) {
            res.status(400).json({
                message: "Invalid notification identifier"
            });
            return;
        }

        const filter = {
            _id: id,
            recipient: req.authUser.id
        };

        let notification = await Notification.findOneAndUpdate(
            { ...filter, readAt: null },
            { $set: { readAt: new Date() } },
            { new: true }
        );

        if (!notification) {
            notification = await Notification.findOne(filter);
        }

        if (!notification) {
            res.status(404).json({
                message: "Notification not found"
            });
            return;
        }

        res.status(200).json({
            message: "Notification marked as read",
            notification
        });
    } catch (error) {
        next(error);
    }
}

export async function markAllAsRead(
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

        const result = await Notification.updateMany(
            {
                recipient: req.authUser.id,
                readAt: null
            },
            {
                $set: { readAt: new Date() }
            }
        );

        res.status(200).json({
            message: "All notifications marked as read",
            updatedCount: result.modifiedCount
        });
    } catch (error) {
        next(error);
    }
}