import mongoose, { Schema, Document, Types } from "mongoose";

export const incidentStatuses = [
    "Open",
    "In Progress",
    "Resolved",
    "Closed"
] as const;

export const incidentPriorities = [
    "Low",
    "Medium",
    "High",
    "Critical"
] as const;

export type IncidentStatus = typeof incidentStatuses[number];
export type IncidentPriority = typeof incidentPriorities[number];

export interface IIncidentHistory {
    action: string;
    performedBy: Types.ObjectId;
    previousValue?: string;
    newValue?: string;
    note?: string;
    createdAt: Date;
}

export interface IIncident extends Document {
    ticketNumber: string;
    title: string;
    description: string;
    category: Types.ObjectId;
    priority: IncidentPriority;
    status: IncidentStatus;
    location: string;
    reportedBy: Types.ObjectId;
    assignedTo: Types.ObjectId | null;
    resolutionNote: string;
    resolvedAt: Date | null;
    closedAt: Date | null;
    history: IIncidentHistory[];
    createdAt: Date;
    updatedAt: Date;
}

const historySchema = new Schema<IIncidentHistory>({
    action: {
        type: String,
        required: true,
        maxlength: 100
    },
    performedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    previousValue: String,
    newValue: String,
    note: {
        type: String,
        maxlength: 2000
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    _id: false
});

const incidentSchema = new Schema<IIncident>({
    ticketNumber: {
        type: String,
        required: true,
        unique: true,
        immutable: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 5,
        maxlength: 150
    },
    description: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 3000
    },
    category: {
        type: Schema.Types.ObjectId,
        ref: "Category",
        required: true
    },
    priority: {
        type: String,
        enum: incidentPriorities,
        default: "Medium"
    },
    status: {
        type: String,
        enum: incidentStatuses,
        default: "Open"
    },
    location: {
        type: String,
        trim: true,
        maxlength: 150,
        default: ""
    },
    reportedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        immutable: true
    },
    assignedTo: {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    resolutionNote: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ""
    },
    resolvedAt: {
        type: Date,
        default: null
    },
    closedAt: {
        type: Date,
        default: null
    },
    history: {
        type: [historySchema],
        default: []
    }
}, {
    timestamps: true,
    optimisticConcurrency: true
});

incidentSchema.index({ reportedBy: 1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1, status: 1 });
incidentSchema.index({ status: 1, priority: 1 });
incidentSchema.index({ category: 1, createdAt: -1 });
incidentSchema.index({ createdAt: -1 });

incidentSchema.index({
    title: "text",
    description: "text"
});

const Incident = mongoose.model<IIncident>(
    "Incident",
    incidentSchema
);

export default Incident;