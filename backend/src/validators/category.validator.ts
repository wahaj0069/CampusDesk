import { z } from "zod";

export const categoryIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid category identifier"
);

export const createCategorySchema = z.object({
    name: z.string()
        .trim()
        .min(2)
        .max(60),

    description: z.string()
        .trim()
        .max(300)
        .optional()
}).strict();

export const updateCategorySchema = z.object({
    name: z.string()
        .trim()
        .min(2)
        .max(60)
        .optional(),

    description: z.string()
        .trim()
        .max(300)
        .optional(),

    isActive: z.boolean().optional()
}).strict().refine(data => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
});

export type CreateCategoryInput =
    z.infer<typeof createCategorySchema>;

export type UpdateCategoryInput =
    z.infer<typeof updateCategorySchema>;