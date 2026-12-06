import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import dashboardService from "../services/dashboardService";
import DashboardCharts from "../components/DashboardCharts";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import {
    formatDate,
    formatNumber,
    formatDuration
} from "../utils/formatters";

function MetricIcon({ name }) {
    const icons = {
        total: (
            <>
                <rect x="4" y="3" width="16" height="18" rx="2" />
                <path d="M8 8h8M8 12h8M8 16h5" />
            </>
        ),
        open: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5m0 4h.01" />
            </>
        ),
        progress: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 6v6l4 2" />
            </>
        ),
        resolved: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="m8 12 3 3 5-6" />
            </>
        ),
        critical: (
            <>
                <path d="M12 3 2 21h20L12 3Z" />
                <path d="M12 9v5m0 3h.01" />
            </>
        ),
        closed: (
            <>
                <rect x="4" y="7" width="16" height="14" rx="2" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2M12 12v4" />
            </>
        )
    };

    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {icons[name]}
        </svg>
    );
}

function MetricCard({ label, value, description, type }) {
    return (
        <article className={`metric-card metric-${type}`}>
            <div className="metric-top">
                <span>{label}</span>

                <div className="metric-icon">
                    <MetricIcon name={type} />
                </div>
            </div>

            <strong className="metric-value">
                {formatNumber(value ?? 0)}
            </strong>

            <span className="metric-description">
                {description}
            </span>
        </article>
    );
}

function getMetrics(role, summary) {
    if (role === "admin") {
        return [
            {
                label: "Total incidents",
                value: summary.total,
                description: "Across the university",
                type: "total"
            },
            {
                label: "Open",
                value: summary.open,
                description: "Awaiting action",
                type: "open"
            },
            {
                label: "In progress",
                value: summary.inProgress,
                description: "Under investigation",
                type: "progress"
            },
            {
                label: "Resolved",
                value: summary.resolved,
                description: "Awaiting closure",
                type: "resolved"
            },
            {
                label: "Critical",
                value: summary.critical,
                description: "Requires urgent attention",
                type: "critical"
            },
            {
                label: "Closed",
                value: summary.closed,
                description: "Completed requests",
                type: "closed"
            }
        ];
    }

    if (role === "technician") {
        return [
            {
                label: "Assigned to me",
                value: summary.assigned,
                description: "My assigned tickets",
                type: "total"
            },
            {
                label: "Pending",
                value: summary.open,
                description: "Awaiting investigation",
                type: "open"
            },
            {
                label: "In progress",
                value: summary.inProgress,
                description: "My ongoing tasks",
                type: "progress"
            },
            {
                label: "Resolved",
                value: summary.resolved,
                description: "Awaiting confirmation",
                type: "resolved"
            },
            {
                label: "Critical tasks",
                value: summary.critical,
                description: "My urgent assignments",
                type: "critical"
            },
            {
                label: "Closed",
                value: summary.closed,
                description: "My completed assignments",
                type: "closed"
            }
        ];
    }

    return [
        {
            label: "My requests",
            value: summary.total,
            description: "Total reported incidents",
            type: "total"
        },
        {
            label: "Awaiting support",
            value: summary.open,
            description: "Open requests",
            type: "open"
        },
        {
            label: "In progress",
            value: summary.inProgress,
            description: "Being investigated",
            type: "progress"
        },
        {
            label: "Resolved",
            value: summary.resolved,
            description: "Awaiting your confirmation",
            type: "resolved"
        },
        {
            label: "Closed",
            value: summary.closed,
            description: "Completed requests",
            type: "closed"
        }
    ];
}

function RecentIncidents({ incidents = [], role }) {
    const isTechnician = role === "technician";

    return (
        <section className="content-card recent-incidents">
            <div className="card-heading">
                <div>
                    <h2>
                        {isTechnician
                            ? "My assigned incidents"
                            : role === "admin"
                                ? "Recent campus incidents"
                                : "My recent requests"}
                    </h2>

                    <p>
                        Recently updated incidents
                    </p>
                </div>

                <Link
                    to={isTechnician
                        ? "/assigned-incidents"
                        : "/incidents"}
                    className="btn btn-secondary"
                >
                    {isTechnician
                        ? "View assignments"
                        : "View incidents"}
                </Link>
            </div>

            {incidents.length === 0 ? (
                <EmptyState
                    title={isTechnician
                        ? "No assigned incidents"
                        : "No incidents yet"}
                    description={isTechnician
                        ? "New assignments will appear here."
                        : "Reported incidents will appear here."}
                />
            ) : (
                <div className="table-container">
                    <table className="data-table dashboard-incidents-table">
                        <thead>
                            <tr>
                                <th>Incident</th>
                                <th>Priority</th>
                                <th>Status</th>
                                <th>Updated</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {incidents.map(incident => (
                                <tr key={incident._id}>
                                    <td>
                                        <div className="dashboard-ticket">
                                            <Link
                                                className="ticket-link"
                                                to={`/incidents/${incident._id}`}
                                            >
                                                {incident.ticketNumber}
                                            </Link>

                                            <strong>
                                                {incident.title}
                                            </strong>

                                            <small>
                                                {incident.category?.name || "Uncategorised"}
                                            </small>
                                        </div>
                                    </td>

                                    <td>
                                        <PriorityBadge
                                            priority={incident.priority}
                                        />
                                    </td>

                                    <td>
                                        <StatusBadge
                                            status={incident.status}
                                        />
                                    </td>

                                    <td>
                                        {formatDate(
                                            incident.updatedAt ||
                                            incident.createdAt
                                        )}
                                    </td>

                                    <td>
                                        <Link
                                            to={`/incidents/${incident._id}`}
                                            className="btn btn-secondary btn-small"
                                        >
                                            {isTechnician ? "Manage" : "View"}
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

function PerformanceSummary({ summary, role }) {
    const resolutionRate = Number(
        summary.resolutionRate || 0
    );

    return (
        <section className="performance-grid dashboard-performance">
            <div className="performance-card">
                <span>Resolution rate</span>

                <strong>
                    {summary.total ? `${resolutionRate}%` : "—"}
                </strong>

                <div className="performance-track">
                    <div
                        className="performance-fill"
                        style={{
                            width: `${Math.min(
                                100,
                                Math.max(0, resolutionRate)
                            )}%`
                        }}
                    />
                </div>
            </div>

            <div className="performance-card">
                <span>Average resolution time</span>

                <strong>
                    {summary.completed > 0
                        ? formatDuration(
                            summary.averageResolutionHours
                        )
                        : "—"}
                </strong>

                <small>Reporting to resolution</small>
            </div>

            <div className="performance-card">
                <span>
                    {role === "technician"
                        ? "Outstanding assignments"
                        : "Outstanding incidents"}
                </span>

                <strong>
                    {formatNumber(summary.outstanding ?? 0)}
                </strong>

                <small>Open and in-progress tickets</small>
            </div>

            {role === "admin" && (
                <div className="performance-card">
                    <span>Unassigned incidents</span>

                    <strong>
                        {formatNumber(summary.unassigned ?? 0)}
                    </strong>

                    <small>Awaiting technician assignment</small>
                </div>
            )}

            {role === "technician" && (
                <div className="performance-card">
                    <span>My reported incidents</span>

                    <strong>
                        {formatNumber(summary.reportedByMe ?? 0)}
                    </strong>

                    <small>Your personal support requests</small>
                </div>
            )}
        </section>
    );
}

export default function Dashboard() {
    const { user } = useAuth();

    const role = user?.role || "user";
    const userId = user?.id || user?._id;

    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshCount, setRefreshCount] = useState(0);
    const [lastUpdated, setLastUpdated] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadDashboard() {
            setLoading(true);
            setError("");
            setStatistics(null);

            try {
                const data =
                    await dashboardService.getStatistics(
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setStatistics(data);
                    setLastUpdated(new Date());
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => controller.abort();
    }, [refreshCount, role, userId]);

    const summary = statistics?.summary || {};
    const metrics = getMetrics(role, summary);

    const firstName =
        user?.fullName?.split(" ")[0] || "User";

    const workspace = {
        admin: {
            label: "ADMINISTRATION",
            title: "Service desk dashboard",
            description: "Monitor campus incidents, assignments and support performance.",
            overview: "Campus incident overview",
            analytics: "University service analytics"
        },

        technician: {
            label: "TECHNICIAN WORKSPACE",
            title: "My work dashboard",
            description: "Track your assigned incidents, priorities and resolution progress.",
            overview: "My assignments",
            analytics: "My performance analytics"
        },

        user: {
            label: "STUDENT SUPPORT",
            title: "My support dashboard",
            description: "Report IT problems and track the progress of your support requests.",
            overview: "My incident overview",
            analytics: "My support activity"
        }
    }[role];

    return (
        <div className={`page dashboard-page dashboard-${role}`}>
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        {workspace.label}
                    </span>

                    <h1>{workspace.title}</h1>

                    <p>{workspace.description}</p>
                </div>

                <div className="page-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={loading}
                        onClick={() =>
                            setRefreshCount(value => value + 1)
                        }
                    >
                        {loading ? "Refreshing..." : "Refresh"}
                    </button>

                    <Link
                        className="btn btn-primary"
                        to={role === "technician"
                            ? "/assigned-incidents"
                            : role === "admin"
                                ? "/incidents"
                                : "/report-incident"}
                    >
                        {role === "technician"
                            ? "My assignments"
                            : role === "admin"
                                ? "Manage incidents"
                                : "+ Report incident"}
                    </Link>
                </div>
            </div>

            <div className="dashboard-welcome">
                <div>
                    <strong>
                        Welcome back, {firstName}
                    </strong>

                    <span>
                        {role === "admin"
                            ? "Administrator portal"
                            : role === "technician"
                                ? "Technician portal"
                                : "Student portal"}
                    </span>
                </div>

                <time>
                    {new Date().toLocaleDateString("en-GB", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    })}
                </time>
            </div>

            {error && (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            )}

            {loading ? (
                <LoadingState
                    message="Loading dashboard statistics..."
                />
            ) : statistics && statistics.role === role ? (
                <>
                    <div className="section-heading">
                        <h2>{workspace.overview}</h2>

                        {lastUpdated && (
                            <span className="last-updated">
                                Updated at{" "}
                                {lastUpdated.toLocaleTimeString(
                                    "en-GB",
                                    {
                                        hour: "2-digit",
                                        minute: "2-digit"
                                    }
                                )}
                            </span>
                        )}
                    </div>

                    <div className="metrics-grid compact-metrics">
                        {metrics.map(metric => (
                            <MetricCard
                                key={metric.type}
                                {...metric}
                            />
                        ))}
                    </div>

                    {role === "technician" && (
                        <RecentIncidents
                            incidents={statistics.recentIncidents}
                            role={role}
                        />
                    )}

                    <PerformanceSummary
                        summary={summary}
                        role={role}
                    />

                    <div className="section-heading">
                        <h2>{workspace.analytics}</h2>
                    </div>

                    <DashboardCharts
                        statistics={statistics}
                        role={role}
                        isStaff={role === "admin"}
                    />

                    {role !== "technician" && (
                        <RecentIncidents
                            incidents={statistics.recentIncidents}
                            role={role}
                        />
                    )}
                </>
            ) : (
                <EmptyState
                    title="Dashboard unavailable"
                    description="Unable to retrieve dashboard statistics."
                    actionLabel="Try again"
                    onAction={() =>
                        setRefreshCount(value => value + 1)
                    }
                />
            )}
        </div>
    );
}