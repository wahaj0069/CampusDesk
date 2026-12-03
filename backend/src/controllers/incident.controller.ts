import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import {
    createIncidentSchema,
    updateIncidentSchema,
    incidentQuerySchema,
    incidentIdSchema
} from "../validators/incident.validator";
import {
    createIncident,
    listIncidents,
    getIncident,
    updateIncident,
    getIncidentHistory,
    IncidentError
} from "../services/incident.service";

function handleError(
    error: unknown,
    res: Response,
    next: NextFunction
): void {
    if (error instanceof IncidentError) {
        res.status(error.statusCode).json({
            message: error.message
        });
        return;
    }

    if (error instanceof mongoose.Error.VersionError) {
        res.status(409).json({
            message: "Incident was updated by another user. Refresh and try again."
        });
        return;
    }

    next(error);
}

export async function create(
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

        const result = createIncidentSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid incident details",
                errors: result.error.issues
            });
            return;
        }

        const incident = await createIncident(
            result.data,
            req.authUser
        );

        res.status(201).json({
            message: "Incident reported successfully",
            incident
        });
    } catch (error) {
        handleError(error, res, next);
    }
}

export async function getAll(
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

        const result = incidentQuerySchema.safeParse(req.query);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid search or filter parameters",
                errors: result.error.issues
            });
            return;
        }

        const data = await listIncidents(
            result.data,
            req.authUser
        );

        res.status(200).json(data);
    } catch (error) {
        handleError(error, res, next);
    }
}

export async function getById(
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

        const result = incidentIdSchema.safeParse(req.params.id);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid incident identifier"
            });
            return;
        }

        const incident = await getIncident(
            result.data,
            req.authUser
        );

        res.status(200).json({ incident });
    } catch (error) {
        handleError(error, res, next);
    }
}

export async function update(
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

        const id = incidentIdSchema.safeParse(req.params.id);

        if (!id.success) {
            res.status(400).json({
                message: "Invalid incident identifier"
            });
            return;
        }

        const result = updateIncidentSchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid incident update",
                errors: result.error.issues
            });
            return;
        }

        const incident = await updateIncident(
            id.data,
            result.data,
            req.authUser
        );

        res.status(200).json({
            message: "Incident updated successfully",
            incident
        });
    } catch (error) {
        handleError(error, res, next);
    }
}

export async function getHistory(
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

        const result = incidentIdSchema.safeParse(req.params.id);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid incident identifier"
            });
            return;
        }

        const history = await getIncidentHistory(
            result.data,
            req.authUser
        );

        res.status(200).json(history);
    } catch (error) {
        handleError(error, res, next);
    }
}