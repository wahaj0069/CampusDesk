import { z } from "zod";

const roleSchema = z.enum([
    "user",
    "technician",
    "admin"
]);

const fullNameSchema = z.string()
    .trim()
    .min(2)
    .max(80);

const emailSchema = z.string()
    .trim()
    .toLowerCase()
    .email("Invalid email address")
    .max(254);

const passwordSchema = z.string()
    .min(8, "Password must contain at least 8 characters")
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/[a-z]/, "Include a lowercase letter")
    .regex(/[0-9]/, "Include a number")
    .refine(value => Buffer.byteLength(value, "utf8") <= 72, {
        message: "Password is too long"
    });

export const userIdSchema = z.string().regex(
    /^[a-fA-F0-9]{24}$/,
    "Invalid user identifier"
);

export const userQuerySchema = z.object({
    search: z.string()
        .trim()
        .max(100)
        .optional(),

    role: roleSchema.optional(),

    isActive: z.enum(["true", "false"])
        .transform(value => value === "true")
        .optional(),

    page: z.string()
        .regex(/^[1-9]\d*$/)
        .optional()
        .transform(value => Number(value ?? "1"))
        .pipe(z.number().int().min(1).max(10000)),

    limit: z.string()
        .regex(/^[1-9]\d*$/)
        .optional()
        .transform(value => Number(value ?? "10"))
        .pipe(z.number().int().min(1).max(100))
}).strict();

export const createUserSchema = z.object({
    fullName: fullNameSchema,

    email: emailSchema,

    password: passwordSchema,

    role: roleSchema,

    department: z.string()
        .trim()
        .max(100)
        .optional(),

    phone: z.string()
        .trim()
        .max(30)
        .optional(),

    isActive: z.boolean().default(true)
}).strict();

export const updateUserSchema = z.object({
    fullName: fullNameSchema.optional(),

    email: emailSchema.optional(),

    password: passwordSchema.optional(),

    role: roleSchema.optional(),

    department: z.string()
        .trim()
        .max(100)
        .optional(),

    phone: z.string()
        .trim()
        .max(30)
        .optional(),

    isActive: z.boolean().optional()
}).strict().refine(data => Object.keys(data).length > 0, {
    message: "Provide at least one field to update"
});

export type UserQuery = z.infer<typeof userQuerySchema>;

export type CreateUserInput = z.infer<typeof createUserSchema>;

export type UpdateUserInput = z.infer<typeof updateUserSchema>;