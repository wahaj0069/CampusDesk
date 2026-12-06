import { useState, useEffect } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import incidentService from "../services/incidentService";
import adminService from "../services/adminService";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import {
    formatDateTime,
    formatRole,
    getInitials
} from "../utils/formatters";

const transitions = {
    Open: ["In Progress"],
    "In Progress": ["Resolved"],
    Resolved: ["Closed", "In Progress"],
    Closed: []
};

const priorities = ["Low", "Medium", "High", "Critical"];

function getId(value) {
    return typeof value === "string"
        ? value
        : value?._id || value?.id || "";
}

function DetailItem({ label, children }) {
    return (
        <div className="detail-item">
            <span>{label}</span>
            <strong>{children || "—"}</strong>
        </div>
    );
}

function IncidentHistory({ history = [] }) {
    const orderedHistory = [...history].sort(
        (first, second) =>
            new Date(second.createdAt) -
            new Date(first.createdAt)
    );

    return (
        <section className="content-card history-card">
            <div className="card-heading">
                <div>
                    <h2>Activity and history</h2>
                    <p>Recorded changes to this incident</p>
                </div>

                <span className="record-count">
                    {history.length} events
                </span>
            </div>

            {history.length === 0 ? (
                <EmptyState
                    title="No activity recorded"
                    description="Incident updates will appear here."
                />
            ) : (
                <div className="history-timeline">
                    {orderedHistory.map((entry, index) => (
                        <article
                            className="history-entry"
                            key={entry._id || `${entry.createdAt}-${index}`}
                        >
                            <div className="history-avatar">
                                {getInitials(entry.performedBy?.fullName)}
                            </div>

                            <div className="history-content">
                                <div className="history-heading">
                                    <strong>
                                        {String(entry.action || "Update")
                                            .replace(/_/g, " ")}
                                    </strong>

                                    <time dateTime={entry.createdAt}>
                                        {formatDateTime(entry.createdAt)}
                                    </time>
                                </div>

                                <div className="history-user">
                                    {entry.performedBy?.fullName ||
                                        "Unknown user"}

                                    {entry.performedBy?.role && (
                                        <span>
                                            {" · "}
                                            {formatRole(entry.performedBy.role)}
                                        </span>
                                    )}
                                </div>

                                {(entry.previousValue != null ||
                                    entry.newValue != null) && (
                                    <div className="history-change">
                                        <span>
                                            {entry.previousValue == null
                                                ? "—"
                                                : String(entry.previousValue)}
                                        </span>

                                        <span aria-hidden="true">→</span>

                                        <strong>
                                            {entry.newValue == null
                                                ? "—"
                                                : String(entry.newValue)}
                                        </strong>
                                    </div>
                                )}

                                {entry.note && (
                                    <p className="history-note">
                                        {entry.note}
                                    </p>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}

function IncidentInformation({ incident }) {
    return (
        <section className="content-card">
            <div className="card-heading">
                <h2>Incident information</h2>
            </div>

            <div className="detail-items">
                <DetailItem label="Ticket number">
                    {incident.ticketNumber}
                </DetailItem>

                <DetailItem label="Status">
                    <StatusBadge status={incident.status} />
                </DetailItem>

                <DetailItem label="Priority">
                    <PriorityBadge priority={incident.priority} />
                </DetailItem>

                <DetailItem label="Category">
                    {incident.category?.name}
                </DetailItem>

                <DetailItem label="Reported by">
                    {incident.reportedBy?.fullName}
                </DetailItem>

                <DetailItem label="Assigned technician">
                    {incident.assignedTo?.fullName || "Unassigned"}
                </DetailItem>

                <DetailItem label="Location">
                    {incident.location || "Not specified"}
                </DetailItem>

                <DetailItem label="Created">
                    {formatDateTime(incident.createdAt)}
                </DetailItem>

                <DetailItem label="Last updated">
                    {formatDateTime(incident.updatedAt)}
                </DetailItem>

                <DetailItem label="Resolved">
                    {formatDateTime(incident.resolvedAt)}
                </DetailItem>

                <DetailItem label="Closed">
                    {formatDateTime(incident.closedAt)}
                </DetailItem>
            </div>
        </section>
    );
}

export default function IncidentDetails() {
    const { id } = useParams();
    const location = useLocation();
    const { user } = useAuth();

    const userId = getId(user);
    const isAdmin = user?.role === "admin";
    const isTechnician = user?.role === "technician";

    const [incident, setIncident] = useState(null);
    const [technicians, setTechnicians] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [technicianError, setTechnicianError] = useState("");
    const [actionError, setActionError] = useState("");
    const [success, setSuccess] = useState(
        location.state?.success || ""
    );

    const [refreshCount, setRefreshCount] = useState(0);
    const [confirmClose, setConfirmClose] = useState(false);
    const [showResolution, setShowResolution] = useState(false);
    const [resolutionNote, setResolutionNote] = useState("");
    const [note, setNote] = useState("");

    const [management, setManagement] = useState({
        status: "",
        priority: "",
        assignedTo: "",
        resolutionNote: ""
    });

    useEffect(() => {
        let active = true;

        async function loadIncident() {
            setLoading(true);
            setError("");

            try {
                const data = await incidentService.getById(id);

                if (active) {
                    setIncident(data.incident);

                    setManagement({
                        status: data.incident.status,
                        priority: data.incident.priority,
                        assignedTo: getId(data.incident.assignedTo),
                        resolutionNote: ""
                    });

                    setConfirmClose(false);
                    setShowResolution(false);
                    setResolutionNote("");
                }
            } catch (error) {
                if (active) {
                    setError(error.message);
                    setIncident(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadIncident();

        return () => {
            active = false;
        };
    }, [id, refreshCount, userId, isAdmin, isTechnician]);

    useEffect(() => {
        if (!isAdmin) {
            return;
        }

        let active = true;

        async function loadTechnicians() {
            setTechnicianError("");

            try {
                const data = await adminService.getTechnicians();

                if (active) {
                    setTechnicians(data.technicians);
                }
            } catch (error) {
                if (active) {
                    setTechnicianError(error.message);
                }
            }
        }

        loadTechnicians();

        return () => {
            active = false;
        };
    }, [isAdmin, refreshCount]);

    function handleManagementChange(event) {
        const { name, value } = event.target;

        setManagement(previous => ({
            ...previous,
            [name]: value
        }));

        setActionError("");
        setSuccess("");
    }

    async function submitUpdate(details, message) {
        if (saving) {
            return false;
        }

        setSaving(true);
        setActionError("");
        setSuccess("");

        try {
            await incidentService.update(id, details);

            setSuccess(message);
            setRefreshCount(value => value + 1);

            return true;
        } catch (error) {
            setActionError(error.message);
            return false;
        } finally {
            setSaving(false);
        }
    }

    async function handleManagementSubmit(event) {
        event.preventDefault();

        if (!isAdmin) {
            return;
        }

        setActionError("");

        const details = {};

        if (management.status !== incident.status) {
            details.status = management.status;
        }

        if (management.priority !== incident.priority) {
            details.priority = management.priority;
        }

        if (
            management.assignedTo !==
            getId(incident.assignedTo)
        ) {
            details.assignedTo =
                management.assignedTo || null;
        }

        if (
            ["In Progress", "Resolved"].includes(management.status) &&
            !management.assignedTo
        ) {
            setActionError(
                "Assign a technician before progressing this incident."
            );
            return;
        }

        if (
            management.status === "Resolved" &&
            incident.status !== "Resolved"
        ) {
            if (management.resolutionNote.trim().length < 5) {
                setActionError(
                    "Provide a resolution note of at least five characters."
                );
                return;
            }

            details.resolutionNote =
                management.resolutionNote.trim();
        }

        if (Object.keys(details).length === 0) {
            setActionError("No changes have been made.");
            return;
        }

        await submitUpdate(
            details,
            "Incident updated successfully."
        );
    }

    async function handleAddNote(event) {
        event.preventDefault();

        if (note.trim().length < 2) {
            setActionError("Enter a meaningful activity note.");
            return;
        }

        const updated = await submitUpdate(
            { note: note.trim() },
            "Activity note added successfully."
        );

        if (updated) {
            setNote("");
        }
    }

    async function handleResolve(event) {
        event.preventDefault();

        if (resolutionNote.trim().length < 5) {
            setActionError(
                "Explain how the incident was resolved."
            );
            return;
        }

        const updated = await submitUpdate(
            {
                status: "Resolved",
                resolutionNote: resolutionNote.trim()
            },
            "Incident resolved successfully. Awaiting closure."
        );

        if (updated) {
            setShowResolution(false);
            setResolutionNote("");
        }
    }

    async function handleCloseIncident() {
        const updated = await submitUpdate(
            { status: "Closed" },
            "Incident closed successfully."
        );

        if (updated) {
            setConfirmClose(false);
        }
    }

    if (loading) {
        return (
            <LoadingState message="Loading incident details..." />
        );
    }

    if (!incident) {
        return (
            <div className="page">
                <EmptyState
                    title="Incident unavailable"
                    description={
                        error || "This incident could not be found."
                    }
                    actionLabel="Try again"
                    onAction={() =>
                        setRefreshCount(value => value + 1)
                    }
                />

                <Link
                    to="/incidents"
                    className="btn btn-secondary"
                >
                    Back to incidents
                </Link>
            </div>
        );
    }

    const isClosed = incident.status === "Closed";

    const isReporter =
        getId(incident.reportedBy) === userId;

    const isAssignedTechnician =
        isTechnician &&
        getId(incident.assignedTo) === userId;

    const canManage =
        isAdmin && !isClosed;

    const canWork =
        isAssignedTechnician && !isClosed;

    const canAddNote =
        canManage || canWork;

    const canClose =
        !isAdmin &&
        isReporter &&
        incident.status === "Resolved";

    const backPath = isAssignedTechnician
        ? "/assigned-incidents"
        : "/incidents";

    const availableStatuses = [
        incident.status,
        ...(transitions[incident.status] || [])
    ];

    return (
        <div className="page incident-details-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        {canWork
                            ? "TECHNICIAN WORKSPACE"
                            : "INCIDENT DETAILS"}
                    </span>

                    <h1>{incident.ticketNumber}</h1>
                    <p>{incident.title}</p>
                </div>

                <div className="page-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={saving}
                        onClick={() => {
                            setActionError("");
                            setRefreshCount(value => value + 1);
                        }}
                    >
                        Refresh
                    </button>

                    <Link
                        to={backPath}
                        className="btn btn-secondary"
                    >
                        Back to {isAssignedTechnician
                            ? "assignments"
                            : "incidents"}
                    </Link>
                </div>
            </div>

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            {actionError && (
                <div className="alert alert-error" role="alert">
                    {actionError}
                </div>
            )}

            <div className="incident-summary-banner">
                <div>
                    <span className="ticket-reference">
                        {incident.ticketNumber}
                    </span>

                    <h2>{incident.title}</h2>

                    <p>
                        Reported on{" "}
                        {formatDateTime(incident.createdAt)}
                    </p>
                </div>

                <div className="incident-summary-badges">
                    <PriorityBadge priority={incident.priority} />
                    <StatusBadge status={incident.status} />
                </div>
            </div>

            <div className="incident-details-grid">
                <div className="incident-main-column">
                    <section className="content-card">
                        <div className="card-heading">
                            <div>
                                <h2>Incident description</h2>
                                <p>Information provided by the reporter</p>
                            </div>
                        </div>

                        <div className="incident-description">
                            {incident.description}
                        </div>

                        {incident.resolutionNote && (
                            <div className="resolution-box">
                                <h3>Resolution note</h3>

                                <p>{incident.resolutionNote}</p>

                                <small>
                                    Resolved on{" "}
                                    {formatDateTime(incident.resolvedAt)}
                                </small>
                            </div>
                        )}
                    </section>

                    {canAddNote && (
                        <section className="content-card">
                            <div className="card-heading">
                                <div>
                                    <h2>Troubleshooting and progress</h2>
                                    <p>
                                        Record investigations and work carried out.
                                    </p>
                                </div>
                            </div>

                            <form
                                className="standard-form"
                                onSubmit={handleAddNote}
                            >
                                <div className="form-group">
                                    <label htmlFor="activity-note">
                                        Progress note
                                    </label>

                                    <textarea
                                        id="activity-note"
                                        value={note}
                                        rows={3}
                                        minLength={2}
                                        maxLength={2000}
                                        placeholder="Describe the work carried out..."
                                        onChange={event =>
                                            setNote(event.target.value)
                                        }
                                        disabled={saving}
                                        required
                                    />

                                    <small className="field-hint">
                                        {note.length}/2000 characters.
                                        Notes are visible to the reporter.
                                    </small>
                                </div>

                                <div className="form-actions">
                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={saving}
                                    >
                                        Add progress note
                                    </button>
                                </div>
                            </form>
                        </section>
                    )}

                    <IncidentHistory
                        history={incident.history || []}
                    />
                </div>

                <aside className="incident-side-column">
                    {canWork && (
                        <section className="content-card technician-work-card">
                            <div className="card-heading">
                                <div>
                                    <h2>My assigned task</h2>
                                    <p>
                                        You are responsible for this incident.
                                    </p>
                                </div>
                            </div>

                            <div className="standard-form">
                                <StatusBadge status={incident.status} />

                                {incident.status === "Open" && (
                                    <>
                                        <p className="muted-text">
                                            Start investigating when you are
                                            ready to work on this ticket.
                                        </p>

                                        <button
                                            type="button"
                                            className="btn btn-primary full-width"
                                            disabled={saving}
                                            onClick={() =>
                                                submitUpdate(
                                                    { status: "In Progress" },
                                                    "Investigation started."
                                                )
                                            }
                                        >
                                            Start investigation
                                        </button>
                                    </>
                                )}

                                {incident.status === "In Progress" && (
                                    <>
                                        <p className="muted-text">
                                            Record your progress and submit
                                            a resolution when the issue is fixed.
                                        </p>

                                        {!showResolution ? (
                                            <button
                                                type="button"
                                                className="btn btn-primary full-width"
                                                disabled={saving}
                                                onClick={() => {
                                                    setActionError("");
                                                    setShowResolution(true);
                                                }}
                                            >
                                                Mark as resolved
                                            </button>
                                        ) : (
                                            <form
                                                className="standard-form"
                                                onSubmit={handleResolve}
                                            >
                                                <div className="form-group">
                                                    <label htmlFor="technician-resolution">
                                                        Resolution report
                                                    </label>

                                                    <textarea
                                                        id="technician-resolution"
                                                        rows={5}
                                                        minLength={5}
                                                        maxLength={2000}
                                                        value={resolutionNote}
                                                        onChange={event =>
                                                            setResolutionNote(
                                                                event.target.value
                                                            )
                                                        }
                                                        placeholder="Explain the issue, the solution and how you verified it..."
                                                        disabled={saving}
                                                        required
                                                    />

                                                    <small className="field-hint">
                                                        {resolutionNote.length}/2000 characters
                                                    </small>
                                                </div>

                                                {actionError && (
                                                    <div className="alert alert-error" role="alert">
                                                        {actionError}
                                                    </div>
                                                )}

                                                <button
                                                    type="submit"
                                                    className="btn btn-primary full-width"
                                                    disabled={saving}
                                                >
                                                    {saving
                                                        ? "Submitting..."
                                                        : "Submit resolution"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-secondary full-width"
                                                    disabled={saving}
                                                    onClick={() => {
                                                        setShowResolution(false);
                                                        setActionError("");
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                            </form>
                                        )}
                                    </>
                                )}

                                {incident.status === "Resolved" && (
                                    <>
                                        <div className="alert alert-success">
                                            Resolution submitted.
                                            Awaiting confirmation and closure.
                                        </div>

                                        <button
                                            type="button"
                                            className="btn btn-secondary full-width"
                                            disabled={saving}
                                            onClick={() =>
                                                submitUpdate(
                                                    { status: "In Progress" },
                                                    "Investigation reopened."
                                                )
                                            }
                                        >
                                            Reopen investigation
                                        </button>
                                    </>
                                )}
                            </div>
                        </section>
                    )}

                    {canManage && (
                        <section className="content-card">
                            <div className="card-heading">
                                <div>
                                    <h2>Incident administration</h2>
                                    <p>Manage assignment, priority and status</p>
                                </div>
                            </div>

                            {technicianError && (
                                <div className="alert alert-warning" role="alert">
                                    {technicianError}
                                </div>
                            )}

                            <form
                                className="standard-form"
                                onSubmit={handleManagementSubmit}
                            >
                                <div className="form-group">
                                    <label htmlFor="assignedTo">
                                        Assign technician
                                    </label>

                                    <select
                                        id="assignedTo"
                                        name="assignedTo"
                                        value={management.assignedTo}
                                        onChange={handleManagementChange}
                                        disabled={saving || Boolean(technicianError)}
                                    >
                                        <option value="">
                                            Unassigned
                                        </option>

                                        {management.assignedTo &&
                                            !technicians.some(
                                                technician =>
                                                    getId(technician) ===
                                                    management.assignedTo
                                            ) && (
                                                <option value={management.assignedTo}>
                                                    {incident.assignedTo?.fullName ||
                                                        "Current technician"}
                                                </option>
                                            )}

                                        {technicians.map(technician => (
                                            <option
                                                key={getId(technician)}
                                                value={getId(technician)}
                                            >
                                                {technician.fullName}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="manage-priority">
                                        Priority
                                    </label>

                                    <select
                                        id="manage-priority"
                                        name="priority"
                                        value={management.priority}
                                        onChange={handleManagementChange}
                                        disabled={saving}
                                    >
                                        {priorities.map(priority => (
                                            <option key={priority} value={priority}>
                                                {priority}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="manage-status">
                                        Status
                                    </label>

                                    <select
                                        id="manage-status"
                                        name="status"
                                        value={management.status}
                                        onChange={handleManagementChange}
                                        disabled={saving}
                                    >
                                        {availableStatuses.map(status => (
                                            <option key={status} value={status}>
                                                {status}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {management.status === "Resolved" &&
                                    incident.status !== "Resolved" && (
                                        <div className="form-group">
                                            <label htmlFor="resolutionNote">
                                                Resolution note
                                            </label>

                                            <textarea
                                                id="resolutionNote"
                                                name="resolutionNote"
                                                rows={4}
                                                minLength={5}
                                                maxLength={2000}
                                                value={management.resolutionNote}
                                                onChange={handleManagementChange}
                                                placeholder="Explain how the issue was resolved."
                                                disabled={saving}
                                                required
                                            />
                                        </div>
                                    )}

                                {actionError && (
                                    <div className="alert alert-error" role="alert">
                                        {actionError}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="btn btn-primary full-width"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : "Save changes"}
                                </button>
                            </form>
                        </section>
                    )}

                    {canClose && (
                        <section className="content-card">
                            <h2>Confirm resolution</h2>

                            <p>
                                If your issue has been fixed,
                                confirm the resolution to close
                                this support ticket.
                            </p>

                            {confirmClose ? (
                                <div className="close-confirmation">
                                    <p>
                                        Are you sure you want
                                        to close this incident?
                                    </p>

                                    <div className="form-actions">
                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={saving}
                                            onClick={() => setConfirmClose(false)}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="button"
                                            className="btn btn-primary"
                                            disabled={saving}
                                            onClick={handleCloseIncident}
                                        >
                                            Confirm closure
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    className="btn btn-primary full-width"
                                    disabled={saving}
                                    onClick={() => setConfirmClose(true)}
                                >
                                    Close incident
                                </button>
                            )}
                        </section>
                    )}

                    {!isAdmin && !canWork && !isClosed && !canClose && (
                        <section className="content-card">
                            <h2>Request progress</h2>

                            <p>
                                {incident.status === "Open"
                                    ? "Your request is awaiting investigation by the IT support team."
                                    : incident.status === "In Progress"
                                        ? "Your assigned technician is investigating this issue."
                                        : "This incident has been resolved."}
                            </p>
                        </section>
                    )}

                    {isClosed && (
                        <section className="content-card closed-card">
                            <StatusBadge status="Closed" />

                            <h3>Incident completed</h3>

                            <p>
                                This incident has been closed.
                                Its history remains available
                                for reference.
                            </p>
                        </section>
                    )}

                    <IncidentInformation incident={incident} />
                </aside>
            </div>
        </div>
    );
}