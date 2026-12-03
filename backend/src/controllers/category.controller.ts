import { Request, Response, NextFunction } from "express";
import Category from "../models/category.model";
import {
    createCategorySchema,
    updateCategorySchema,
    categoryIdSchema
} from "../validators/category.validator";

export async function getCategories(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const filter = req.authUser?.role === "admin"
            ? {}
            : { isActive: true };

        const categories = await Category.find(filter)
            .collation({ locale: "en", strength: 2 })
            .sort({ name: 1 })
            .lean();

        res.status(200).json({ categories });
    } catch (error) {
        next(error);
    }
}

export async function createCategory(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = createCategorySchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid category details",
                errors: result.error.issues
            });
            return;
        }

        const existingCategory = await Category.findOne({
            name: result.data.name
        }).collation({ locale: "en", strength: 2 });

        if (existingCategory) {
            res.status(409).json({
                message: "Category already exists"
            });
            return;
        }

        const category = await Category.create({
            name: result.data.name,
            description: result.data.description || ""
        });

        res.status(201).json({
            message: "Category created successfully",
            category
        });
    } catch (error) {
        next(error);
    }
}

export async function updateCategory(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const id = categoryIdSchema.safeParse(req.params.id);

        if (!id.success) {
            res.status(400).json({
                message: "Invalid category identifier"
            });
            return;
        }

        const result = updateCategorySchema.safeParse(req.body);

        if (!result.success) {
            res.status(400).json({
                message: "Invalid category update",
                errors: result.error.issues
            });
            return;
        }

        if (result.data.name) {
            const duplicate = await Category.findOne({
                name: result.data.name,
                _id: { $ne: id.data }
            }).collation({ locale: "en", strength: 2 });

            if (duplicate) {
                res.status(409).json({
                    message: "Category name already exists"
                });
                return;
            }
        }

        const category = await Category.findByIdAndUpdate(
            id.data,
            { $set: result.data },
            {
                new: true,
                runValidators: true
            }
        );

        if (!category) {
            res.status(404).json({
                message: "Category not found"
            });
            return;
        }

        res.status(200).json({
            message: "Category updated successfully",
            category
        });
    } catch (error) {
        next(error);
    }
}