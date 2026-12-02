import mongoose, { Schema, Document, Types } from "mongoose";

export interface INotification extends Document {
    recipient: Types.ObjectId;
    incident: Types.ObjectId;
    title: string;
    message: string;
    type: "assignment" | "status" | "incident";
    readAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

const notificationSchema = new Schema<INotification>({
    recipient: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    incident: {
        type: Schema.Types.ObjectId,
        ref: "Incident",
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },
    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 500
    },
    type: {
        type: String,
        enum: ["assignment", "status", "incident"],
        required: true
    },
    readAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true,
    versionKey: false
});

notificationSchema.index({
    recipient: 1,
    createdAt: -1
});

notificationSchema.index({
    recipient: 1,
    readAt: 1
});

const Notification = mongoose.model<INotification>(
    "Notification",
    notificationSchema
);

export default Notification;