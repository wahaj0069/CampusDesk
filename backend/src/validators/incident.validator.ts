import { z } from "zod";
import {
    incidentStatuses,
    incidentPriorities
} from "../models/incident.model";

const objectId = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid record identifier"
);

export const createIncidentSchema = z.object({
    title: z.string()
        .trim()
        .min(5)
        .max(150),

    description: z.string()
        .trim()
        .min(10)
        .max(3000),

    category: objectId,

    priority: z.enum(incidentPriorities),

    location: z.string()
        .trim()
        .max(150)
        .optional()
}).strict();

export const updateIncidentSchema = z.object({
    status: z.enum(incidentStatuses).optional(),

    priority: z.enum(incidentPriorities).optional(),

    assignedTo: objectId.nullable().optional(),

    resolutionNote: z.string()
        .trim()
        .min(5)
        .max(2000)
        .optional(),

    note: z.string()
        .trim()
        .min(2)
        .max(2000)
        .optional()
}).strict().refine(data => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
});

export const incidentQuerySchema = z.object({
    search: z.string()
        .trim()
        .max(150)
        .optional(),

    status: z.enum(incidentStatuses).optional(),

    priority: z.enum(incidentPriorities).optional(),

    category: objectId.optional(),

    assignedTo: objectId.optional(),

    page: z.string()
        .regex(/^[1-9]\d*$/)
        .optional()
        .transform(value => Number(value ?? "1"))
        .pipe(z.number().int().min(1).max(10000)),

    limit: z.string()
        .regex(/^[1-9]\d*$/)
        .optional()
        .transform(value => Number(value ?? "10"))
        .pipe(z.number().int().min(1).max(100)),

    sort: z.enum([
        "newest",
        "oldest",
        "recentlyUpdated"
    ]).default("newest")
}).strict();

export const incidentIdSchema = objectId;

export type CreateIncidentInput =
    z.infer<typeof createIncidentSchema>;

export type UpdateIncidentInput =
    z.infer<typeof updateIncidentSchema>;

export type IncidentQuery =
    z.infer<typeof incidentQuerySchema>;