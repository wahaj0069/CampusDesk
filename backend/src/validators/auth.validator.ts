import { z } from "zod";

export const registerSchema = z.object({
    fullName: z.string().trim().min(2).max(80),

    email: z.string().trim().email().max(254).toLowerCase(),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .max(72)
        .regex(/[A-Z]/, "Include an uppercase letter")
        .regex(/[a-z]/, "Include a lowercase letter")
        .regex(/[0-9]/, "Include a number")
        .refine(value => Buffer.byteLength(value, "utf8") <= 72, {
            message: "Password is too long"
        }),

    department: z.string().trim().max(100).optional(),

    phone: z.string().trim().max(25).optional()
}).strict();

export const loginSchema = z.object({
    email: z.string().trim().email().max(254).toLowerCase(),
    password: z.string().min(1).max(72)
}).strict();

export const profileSchema = z.object({
    fullName: z.string().trim().min(2).max(80).optional(),
    department: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(25).optional()
}).strict().refine(data => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
});