import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
    fullName: string;
    email: string;
    password: string;
    role: "user" | "technician" | "admin";
    department: string;
    phone: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<IUser>({
    fullName: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 80
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    role: {
        type: String,
        enum: ["user", "technician", "admin"],
        default: "user"
    },
    department: {
        type: String,
        trim: true,
        default: "",
        maxlength: 100
    },
    phone: {
        type: String,
        trim: true,
        default: "",
        maxlength: 25
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    versionKey: false
});

userSchema.index({ role: 1, isActive: 1 });

const User = mongoose.model<IUser>("User", userSchema);

export default User;