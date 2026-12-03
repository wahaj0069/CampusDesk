import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

export function notFound(req: Request, res: Response): void {
    res.status(404).json({
        message: "Endpoint not found"
    });
}

export function errorHandler(
    error: unknown,
    req: Request,
    res: Response,
    next: NextFunction
): void {
    if (res.headersSent) {
        next(error);
        return;
    }

    if (error instanceof mongoose.Error.ValidationError) {
        res.status(400).json({
            message: "Data validation failed",
            errors: Object.values(error.errors).map(item => item.message)
        });
        return;
    }

    if (error instanceof mongoose.Error.CastError) {
        res.status(400).json({
            message: "Invalid record identifier"
        });
        return;
    }

    if (typeof error === "object" && error !== null) {
        if ("code" in error && error.code === 11000) {
            res.status(409).json({
                message: "Record already exists"
            });
            return;
        }

        if ("type" in error && error.type === "entity.parse.failed") {
            res.status(400).json({
                message: "Invalid JSON request"
            });
            return;
        }

        if ("type" in error && error.type === "entity.too.large") {
            res.status(413).json({
                message: "Request is too large"
            });
            return;
        }
    }

    console.error("Server error:", error instanceof Error
        ? error.name
        : "Unknown error");

    res.status(500).json({
        message: "An unexpected server error occurred"
    });
}