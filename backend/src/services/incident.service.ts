import { randomBytes } from "crypto";
import { Types } from "mongoose";
import Incident, {
    IncidentStatus,
    IncidentPriority,
    IIncidentHistory
} from "../models/incident.model";
import Category from "../models/category.model";
import User, { IUser } from "../models/user.model";
import Notification from "../models/notification.model";
import {
    CreateIncidentInput,
    UpdateIncidentInput,
    IncidentQuery
} from "../validators/incident.validator";

type Actor = {
    id: string;
    role: IUser["role"];
};

type IncidentFilter = {
    reportedBy?: Types.ObjectId;
    assignedTo?: Types.ObjectId;
    category?: Types.ObjectId;
    status?: IncidentStatus;
    priority?: IncidentPriority;
    ticketNumber?: RegExp;
    $or?: {
        reportedBy?: Types.ObjectId;
        assignedTo?: Types.ObjectId;
    }[];
    $text?: {
        $search: string;
    };
};

type Notice = {
    recipient: Types.ObjectId;
    incident: Types.ObjectId;
    title: string;
    message: string;
    type: "assignment" | "status" | "incident";
};

export class IncidentError extends Error {
    constructor(
        public statusCode: number,
        message: string
    ) {
        super(message);
        this.name = "IncidentError";
    }
}

const transitions: Record<IncidentStatus, IncidentStatus[]> = {
    Open: ["In Progress"],
    "In Progress": ["Resolved"],
    Resolved: ["Closed", "In Progress"],
    Closed: []
};

function accessFilter(actor: Actor): IncidentFilter {
    const userId = new Types.ObjectId(actor.id);

    if (actor.role === "admin") {
        return {};
    }

    if (actor.role === "technician") {
        return {
            $or: [
                { assignedTo: userId },
                { reportedBy: userId }
            ]
        };
    }

    return {
        reportedBy: userId
    };
}

async function sendNotifications(notices: Notice[]): Promise<void> {
    if (notices.length === 0) {
        return;
    }

    try {
        await Notification.insertMany(notices);
    } catch {
        console.error("Unable to save incident notifications");
    }
}

export async function createIncident(
    data: CreateIncidentInput,
    actor: Actor
) {
    const category = await Category.findOne({
        _id: data.category,
        isActive: true
    });

    if (!category) {
        throw new IncidentError(400, "Invalid or inactive category");
    }

    const ticketNumber =
        "INC-" + randomBytes(6).toString("hex").toUpperCase();

    const incident = await Incident.create({
        ticketNumber,
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        location: data.location || "",
        reportedBy: actor.id,
        status: "Open",
        history: [{
            action: "Incident created",
            performedBy: actor.id,
            newValue: "Open",
            createdAt: new Date()
        }]
    });

    try {
        const administrators = await User.find({
            role: "admin",
            isActive: true,
            _id: { $ne: actor.id }
        }).select("_id");

        await sendNotifications(
            administrators.map(admin => ({
                recipient: new Types.ObjectId(admin.id),
                incident: new Types.ObjectId(incident.id),
                title: "New incident reported",
                message: `${ticketNumber}: ${incident.title}`,
                type: "incident"
            }))
        );
    } catch {
        console.error("Unable to notify administrators");
    }

    return getIncident(incident.id, actor);
}

export async function listIncidents(
    query: IncidentQuery,
    actor: Actor
) {
    const filter: IncidentFilter = accessFilter(actor);

    if (query.status) {
        filter.status = query.status;
    }

    if (query.priority) {
        filter.priority = query.priority;
    }

    if (query.category) {
        filter.category = new Types.ObjectId(query.category);
    }

    if (query.assignedTo) {
        if (
            actor.role === "technician" &&
            query.assignedTo.toLowerCase() !== actor.id.toLowerCase()
        ) {
            throw new IncidentError(
                403,
                "You can only filter assignments to your own account"
            );
        }

        filter.assignedTo = new Types.ObjectId(query.assignedTo);
    }

    if (query.search) {
        const search = query.search.trim();

        if (/^INC(?:-[A-Z0-9-]*)?$/i.test(search)) {
            filter.ticketNumber = new RegExp(
                "^" + search.toUpperCase()
            );
        } else if (search) {
            filter.$text = {
                $search: search
            };
        }
    }

    const sorting = {
        newest: { createdAt: -1, _id: -1 },
        oldest: { createdAt: 1, _id: 1 },
        recentlyUpdated: { updatedAt: -1, _id: -1 }
    } as const;

    const skip = (query.page - 1) * query.limit;

    const [incidents, total] = await Promise.all([
        Incident.find(filter)
            .select("-history -__v")
            .populate("category", "name")
            .populate("reportedBy", "fullName")
            .populate("assignedTo", "fullName")
            .sort(sorting[query.sort])
            .skip(skip)
            .limit(query.limit)
            .lean(),

        Incident.countDocuments(filter)
    ]);

    return {
        incidents,
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit)
        }
    };
}

export async function getIncident(
    id: string,
    actor: Actor
) {
    const incident = await Incident.findOne({
        _id: id,
        ...accessFilter(actor)
    })
        .select("-__v")
        .populate("category", "name description")
        .populate("reportedBy", "fullName")
        .populate("assignedTo", "fullName")
        .populate("history.performedBy", "fullName role");

    if (!incident) {
        throw new IncidentError(404, "Incident not found");
    }

    return incident;
}

export async function updateIncident(
    id: string,
    data: UpdateIncidentInput,
    actor: Actor
) {
    const incident = await Incident.findOne({
        _id: id,
        ...accessFilter(actor)
    });

    if (!incident) {
        throw new IncidentError(404, "Incident not found");
    }

    const isReporter =
        incident.reportedBy.toString() === actor.id;

    const isAssignedTechnician =
        actor.role === "technician" &&
        incident.assignedTo?.toString() === actor.id;

    const fields = Object.keys(data);

    const closingOwnIncident =
        isReporter &&
        fields.length === 1 &&
        data.status === "Closed" &&
        incident.status === "Resolved";

    if (actor.role === "user" && !closingOwnIncident) {
        throw new IncidentError(
            403,
            "You can only close your own resolved incidents"
        );
    }

    if (actor.role === "technician") {
        if (data.assignedTo !== undefined) {
            throw new IncidentError(
                403,
                "Only administrators can assign or reassign technicians"
            );
        }

        if (data.priority !== undefined) {
            throw new IncidentError(
                403,
                "Only administrators can change incident priorities"
            );
        }

        if (!closingOwnIncident) {
            if (!isAssignedTechnician) {
                throw new IncidentError(
                    403,
                    "You can only manage incidents assigned to you"
                );
            }

            if (data.status === "Closed") {
                throw new IncidentError(
                    403,
                    "Only the reporter or an administrator can close this incident"
                );
            }
        }
    }

    if (incident.status === "Closed") {
        throw new IncidentError(
            409,
            "Closed incidents cannot be modified"
        );
    }

    const history: IIncidentHistory[] = [];
    const notices: Notice[] = [];
    const performedBy = new Types.ObjectId(actor.id);
    const incidentId = new Types.ObjectId(incident.id);
    const now = new Date();

    if (data.assignedTo !== undefined) {
        if (actor.role !== "admin") {
            throw new IncidentError(
                403,
                "Administrator permission required"
            );
        }

        const previous =
            incident.assignedTo?.toString() || "";

        let updated = "";

        if (data.assignedTo !== null) {
            const technician = await User.findOne({
                _id: data.assignedTo,
                role: "technician",
                isActive: true
            });

            if (!technician) {
                throw new IncidentError(
                    400,
                    "Assigned technician is unavailable"
                );
            }

            updated = technician.id;
        }

        if (previous !== updated) {
            incident.assignedTo = updated
                ? new Types.ObjectId(updated)
                : null;

            history.push({
                action: "Assignment updated",
                performedBy,
                previousValue: previous || "Unassigned",
                newValue: updated || "Unassigned",
                createdAt: now
            });

            if (updated && updated !== actor.id) {
                notices.push({
                    recipient: new Types.ObjectId(updated),
                    incident: incidentId,
                    title: "Incident assigned",
                    message: `You have been assigned ${incident.ticketNumber}.`,
                    type: "assignment"
                });
            }
        }
    }

    if (
        data.priority !== undefined &&
        data.priority !== incident.priority
    ) {
        if (actor.role !== "admin") {
            throw new IncidentError(
                403,
                "Administrator permission required"
            );
        }

        history.push({
            action: "Priority updated",
            performedBy,
            previousValue: incident.priority,
            newValue: data.priority,
            createdAt: now
        });

        incident.priority = data.priority;
    }

    const targetStatus =
        data.status || incident.status;

    if (
        ["In Progress", "Resolved"].includes(targetStatus) &&
        !incident.assignedTo
    ) {
        throw new IncidentError(
            400,
            "Assign a technician before progressing the incident"
        );
    }

    if (data.resolutionNote !== undefined) {
        if (targetStatus !== "Resolved") {
            throw new IncidentError(
                400,
                "Resolution notes require a resolved incident"
            );
        }

        if (data.resolutionNote !== incident.resolutionNote) {
            history.push({
                action: "Resolution note updated",
                performedBy,
                previousValue: incident.resolutionNote,
                newValue: data.resolutionNote,
                createdAt: now
            });

            incident.resolutionNote = data.resolutionNote;
        }
    }

    if (
        data.status &&
        data.status !== incident.status
    ) {
        const previousStatus = incident.status;

        if (!transitions[previousStatus].includes(data.status)) {
            throw new IncidentError(
                409,
                `Cannot change status from ${previousStatus} to ${data.status}`
            );
        }

        if (data.status === "Resolved") {
            if (!incident.resolutionNote.trim()) {
                throw new IncidentError(
                    400,
                    "A resolution note is required"
                );
            }

            incident.resolvedAt = now;
        }

        if (
            previousStatus === "Resolved" &&
            data.status === "In Progress"
        ) {
            incident.resolvedAt = null;
            incident.resolutionNote = "";
        }

        if (data.status === "Closed") {
            incident.closedAt = now;
        }

        incident.status = data.status;

        history.push({
            action: "Status updated",
            performedBy,
            previousValue: previousStatus,
            newValue: data.status,
            createdAt: now
        });

        const recipients = new Set<string>([
            incident.reportedBy.toString()
        ]);

        if (incident.assignedTo) {
            recipients.add(
                incident.assignedTo.toString()
            );
        }

        recipients.delete(actor.id);

        for (const recipient of recipients) {
            notices.push({
                recipient: new Types.ObjectId(recipient),
                incident: incidentId,
                title: "Incident status updated",
                message: `${incident.ticketNumber} is now ${data.status}.`,
                type: "status"
            });
        }
    }

    if (data.note) {
        history.push({
            action: "Progress note added",
            performedBy,
            note: data.note,
            createdAt: now
        });
    }

    if (history.length === 0) {
        throw new IncidentError(
            400,
            "No changes were made"
        );
    }

    incident.history.push(...history);

    await incident.save();
    await sendNotifications(notices);

    return getIncident(id, actor);
}

export async function getIncidentHistory(
    id: string,
    actor: Actor
) {
    const incident = await getIncident(id, actor);

    return {
        ticketNumber: incident.ticketNumber,
        history: incident.history
    };
}