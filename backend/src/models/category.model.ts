import mongoose, { Schema, Document } from "mongoose";

export interface ICategory extends Document {
    name: string;
    description: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const categorySchema = new Schema<ICategory>({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 60
    },
    description: {
        type: String,
        trim: true,
        maxlength: 300,
        default: ""
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    versionKey: false
});

categorySchema.index(
    { name: 1 },
    {
        unique: true,
        collation: {
            locale: "en",
            strength: 2
        }
    }
);

categorySchema.index({ isActive: 1 });

const Category = mongoose.model<ICategory>(
    "Category",
    categorySchema
);

export default Category;