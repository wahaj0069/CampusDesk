import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import incidentService from "../services/incidentService";
import adminService from "../services/adminService";
import StatusBadge from "../components/StatusBadge";
import PriorityBadge from "../components/PriorityBadge";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import Pagination from "../components/Pagination";
import {
    formatDate,
    formatDateTime
} from "../utils/formatters";
import exportCsv from "../utils/exportCsv";

const defaultFilters = {
    search: "",
    status: "",
    priority: "",
    category: "",
    assignedTo: "",
    sort: "newest",
    page: 1,
    limit: 10
};

const statuses = [
    "Open",
    "In Progress",
    "Resolved",
    "Closed"
];

const priorities = [
    "Low",
    "Medium",
    "High",
    "Critical"
];

function getId(value) {
    return typeof value === "string"
        ? value
        : value?._id || value?.id || "";
}

function IncidentTable({
    incidents,
    isAdmin,
    isTechnician,
    assignedOnly,
    userId
}) {
    return (
        <div className="table-container compact-incident-container">
            <table className="data-table compact-incidents-table">
                <colgroup>
                    <col className="incident-col-reference" />
                    <col className="incident-col-priority" />
                    <col className="incident-col-status" />
                    <col className="incident-col-people" />
                    <col className="incident-col-date" />
                    <col className="incident-col-action" />
                </colgroup>

                <thead>
                    <tr>
                        <th>Incident</th>
                        <th>Priority</th>
                        <th>Status</th>

                        <th>
                            {isAdmin
                                ? "People"
                                : assignedOnly
                                    ? "Reported by"
                                    : "Assigned to"}
                        </th>

                        <th>Reported</th>
                        <th className="incident-action-cell">
                            Action
                        </th>
                    </tr>
                </thead>

                <tbody>
                    {incidents.map(incident => {
                        const assignedToMe =
                            isTechnician &&
                            getId(incident.assignedTo) === userId;

                        const reportedByMe =
                            getId(incident.reportedBy) === userId;

                        const canManage =
                            incident.status !== "Closed" &&
                            (isAdmin || assignedToMe);

                        return (
                            <tr key={incident._id}>
                                <td>
                                    <div className="incident-record">
                                        <Link
                                            className="ticket-link"
                                            to={`/incidents/${incident._id}`}
                                        >
                                            {incident.ticketNumber}
                                        </Link>

                                        <strong
                                            className="incident-record-title"
                                            title={incident.title}
                                        >
                                            {incident.title}
                                        </strong>

                                        <span className="incident-record-category">
                                            {incident.category?.name ||
                                                "Uncategorised"}
                                        </span>

                                        {isTechnician && !assignedOnly && (
                                            <span className="incident-record-scope">
                                                {assignedToMe && reportedByMe
                                                    ? "My assignment and report"
                                                    : assignedToMe
                                                        ? "My assignment"
                                                        : "My report"}
                                            </span>
                                        )}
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
                                    <div className="incident-people">
                                        {isAdmin ? (
                                            <>
                                                <div>
                                                    <small>Reporter</small>
                                                    <strong>
                                                        {incident.reportedBy?.fullName ||
                                                            "Unknown"}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <small>Technician</small>
                                                    <strong>
                                                        {incident.assignedTo?.fullName ||
                                                            "Unassigned"}
                                                    </strong>
                                                </div>
                                            </>
                                        ) : assignedOnly ? (
                                            <strong>
                                                {incident.reportedBy?.fullName ||
                                                    "Unknown"}
                                            </strong>
                                        ) : (
                                            <strong>
                                                {assignedToMe
                                                    ? "You"
                                                    : incident.assignedTo?.fullName ||
                                                        "Unassigned"}
                                            </strong>
                                        )}
                                    </div>
                                </td>

                                <td className="incident-date-cell">
                                    {formatDate(incident.createdAt)}
                                </td>

                                <td className="incident-action-cell">
                                    <Link
                                        to={`/incidents/${incident._id}`}
                                        className="btn btn-small btn-secondary"
                                        aria-label={`${
                                            canManage ? "Manage" : "View"
                                        } ${incident.title}`}
                                    >
                                        {canManage ? "Manage" : "View"}
                                    </Link>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

export default function IncidentList() {
    const { user } = useAuth();
    const location = useLocation();

    const userId = getId(user);
    const isAdmin = user?.role === "admin";
    const isTechnician = user?.role === "technician";

    const assignedOnly =
        isTechnician &&
        location.pathname === "/assigned-incidents";

    const [filters, setFilters] = useState({
        ...defaultFilters
    });

    const [searchInput, setSearchInput] = useState("");
    const [incidents, setIncidents] = useState([]);
    const [categories, setCategories] = useState([]);
    const [technicians, setTechnicians] = useState([]);

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
    });

    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState("");
    const [filterError, setFilterError] = useState("");
    const [success, setSuccess] = useState("");
    const [refreshCount, setRefreshCount] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadFilterOptions() {
            setFilterError("");

            try {
                const requests = [
                    incidentService.getCategories()
                ];

                if (isAdmin) {
                    requests.push(
                        adminService.getTechnicians()
                    );
                }

                const results =
                    await Promise.allSettled(requests);

                if (!active) {
                    return;
                }

                if (results[0].status === "fulfilled") {
                    setCategories(
                        results[0].value.categories || []
                    );
                }

                if (
                    isAdmin &&
                    results[1]?.status === "fulfilled"
                ) {
                    setTechnicians(
                        results[1].value.technicians || []
                    );
                } else {
                    setTechnicians([]);
                }

                if (
                    results.some(
                        result => result.status === "rejected"
                    )
                ) {
                    setFilterError(
                        "Some filter options could not be loaded."
                    );
                }
            } catch {
                if (active) {
                    setFilterError(
                        "Unable to load filter options."
                    );
                }
            }
        }

        loadFilterOptions();

        return () => {
            active = false;
        };
    }, [isAdmin, userId, refreshCount]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadIncidents() {
            setLoading(true);
            setError("");
            setIncidents([]);

            const query = {
                ...filters
            };

            if (!isAdmin) {
                delete query.assignedTo;
            }

            if (assignedOnly) {
                query.assignedTo = userId;
            }

            try {
                const data = await incidentService.getAll(
                    query,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setIncidents(data.incidents);
                    setPagination(data.pagination);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error.message);
                    setIncidents([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadIncidents();

        return () => controller.abort();
    }, [
        filters,
        assignedOnly,
        userId,
        isAdmin,
        refreshCount
    ]);

    function changeFilter(name, value) {
        setSuccess("");

        setFilters(previous => ({
            ...previous,
            [name]: value,
            page: 1
        }));
    }

    function handleSearch(event) {
        event.preventDefault();

        changeFilter(
            "search",
            searchInput.trim()
        );
    }

    function clearFilters() {
        setSearchInput("");
        setFilters({ ...defaultFilters });
        setSuccess("");
    }

    function changePage(page) {
        setFilters(previous => ({
            ...previous,
            page
        }));
    }

    async function handleExport() {
        setExporting(true);
        setError("");
        setSuccess("");

        try {
            const query = {
                ...filters,
                page: 1,
                limit: 100
            };

            if (!isAdmin) {
                delete query.assignedTo;
            }

            if (assignedOnly) {
                query.assignedTo = userId;
            }

            const firstPage =
                await incidentService.getAll(query);

            const records = [...firstPage.incidents];

            for (
                let page = 2;
                page <= firstPage.pagination.totalPages;
                page++
            ) {
                const data = await incidentService.getAll({
                    ...query,
                    page
                });

                records.push(...data.incidents);
            }

            const uniqueRecords = Array.from(
                new Map(
                    records.map(record => [
                        record._id,
                        record
                    ])
                ).values()
            );

            if (uniqueRecords.length === 0) {
                setSuccess(
                    "There are no matching records to export."
                );
                return;
            }

            const columns = [
                {
                    label: "Ticket Number",
                    key: "ticketNumber"
                },
                {
                    label: "Title",
                    key: "title"
                },
                {
                    label: "Description",
                    key: "description"
                },
                {
                    label: "Category",
                    value: row => row.category?.name
                },
                {
                    label: "Priority",
                    key: "priority"
                },
                {
                    label: "Status",
                    key: "status"
                },
                {
                    label: "Location",
                    key: "location"
                },
                {
                    label: "Reported By",
                    value: row => row.reportedBy?.fullName
                },
                {
                    label: "Assigned To",
                    value: row =>
                        row.assignedTo?.fullName || "Unassigned"
                },
                {
                    label: "Reported Date",
                    value: row =>
                        formatDateTime(row.createdAt)
                },
                {
                    label: "Resolved Date",
                    value: row =>
                        formatDateTime(row.resolvedAt)
                }
            ];

            const date = new Date()
                .toISOString()
                .slice(0, 10);

            const fileName = assignedOnly
                ? `CampusDesk-Assignments-${date}.csv`
                : `CampusDesk-Incidents-${date}.csv`;

            exportCsv(
                fileName,
                columns,
                uniqueRecords
            );

            setSuccess(
                `CSV export prepared for ${uniqueRecords.length} incidents.`
            );
        } catch (error) {
            setError(error.message);
        } finally {
            setExporting(false);
        }
    }

    const pageTitle = assignedOnly
        ? "My assigned incidents"
        : isAdmin
            ? "All incidents"
            : "My incidents";

    const pageDescription = assignedOnly
        ? "Investigate, manage and resolve incidents assigned to you."
        : isAdmin
            ? "Monitor, assign and manage campus IT incidents."
            : isTechnician
                ? "View your assigned incidents and personal support requests."
                : "Review and track your reported support requests.";

    return (
        <div className="page incidents-page compact-incidents-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        {isAdmin
                            ? "INCIDENT MANAGEMENT"
                            : isTechnician
                                ? "TECHNICIAN WORKSPACE"
                                : "STUDENT SUPPORT"}
                    </span>

                    <h1>{pageTitle}</h1>

                    <p>{pageDescription}</p>
                </div>

                <div className="page-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleExport}
                        disabled={
                            exporting ||
                            loading ||
                            pagination.total === 0
                        }
                    >
                        {exporting
                            ? "Exporting..."
                            : "Export CSV"}
                    </button>

                    {!assignedOnly && (
                        <Link
                            to="/report-incident"
                            className="btn btn-primary"
                        >
                            + Report incident
                        </Link>
                    )}

                    {assignedOnly && (
                        <Link
                            to="/dashboard"
                            className="btn btn-primary"
                        >
                            My dashboard
                        </Link>
                    )}
                </div>
            </div>

            {error && (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            )}

            {filterError && (
                <div className="alert alert-warning" role="alert">
                    {filterError}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <section className="content-card filter-card compact-filter-card">
                <div className="card-heading">
                    <div>
                        <h2>Search and filters</h2>
                        <p>Find the incidents you need.</p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-text"
                        onClick={clearFilters}
                    >
                        Clear filters
                    </button>
                </div>

                <form
                    className="search-form"
                    onSubmit={handleSearch}
                >
                    <input
                        type="search"
                        value={searchInput}
                        onChange={event =>
                            setSearchInput(event.target.value)
                        }
                        placeholder="Search ticket number, title or description..."
                        aria-label="Search incidents"
                    />

                    <button
                        type="submit"
                        className="btn btn-primary"
                    >
                        Search
                    </button>
                </form>

                <div className="filters-grid">
                    <div className="form-group">
                        <label htmlFor="filter-status">
                            Status
                        </label>

                        <select
                            id="filter-status"
                            value={filters.status}
                            onChange={event =>
                                changeFilter(
                                    "status",
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                All statuses
                            </option>

                            {statuses.map(status => (
                                <option
                                    key={status}
                                    value={status}
                                >
                                    {status}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="filter-priority">
                            Priority
                        </label>

                        <select
                            id="filter-priority"
                            value={filters.priority}
                            onChange={event =>
                                changeFilter(
                                    "priority",
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                All priorities
                            </option>

                            {priorities.map(priority => (
                                <option
                                    key={priority}
                                    value={priority}
                                >
                                    {priority}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="filter-category">
                            Category
                        </label>

                        <select
                            id="filter-category"
                            value={filters.category}
                            onChange={event =>
                                changeFilter(
                                    "category",
                                    event.target.value
                                )
                            }
                        >
                            <option value="">
                                All categories
                            </option>

                            {categories.map(category => (
                                <option
                                    key={category._id}
                                    value={category._id}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {isAdmin && (
                        <div className="form-group">
                            <label htmlFor="filter-technician">
                                Assigned technician
                            </label>

                            <select
                                id="filter-technician"
                                value={filters.assignedTo}
                                onChange={event =>
                                    changeFilter(
                                        "assignedTo",
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">
                                    All technicians
                                </option>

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
                    )}

                    <div className="form-group">
                        <label htmlFor="filter-sort">
                            Sort by
                        </label>

                        <select
                            id="filter-sort"
                            value={filters.sort}
                            onChange={event =>
                                changeFilter(
                                    "sort",
                                    event.target.value
                                )
                            }
                        >
                            <option value="newest">
                                Newest first
                            </option>

                            <option value="oldest">
                                Oldest first
                            </option>

                            <option value="recentlyUpdated">
                                Recently updated
                            </option>
                        </select>
                    </div>
                </div>
            </section>

            <section className="content-card incident-records-card">
                <div className="card-heading">
                    <div>
                        <h2>
                            {assignedOnly
                                ? "My assignments"
                                : "Incident records"}
                        </h2>

                        <p>
                            {loading
                                ? "Retrieving incidents..."
                                : `${pagination.total} matching incidents`}
                        </p>
                    </div>

                    <div className="table-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={loading}
                            onClick={() =>
                                setRefreshCount(
                                    value => value + 1
                                )
                            }
                        >
                            Refresh
                        </button>

                        <select
                            aria-label="Records per page"
                            value={filters.limit}
                            onChange={event =>
                                changeFilter(
                                    "limit",
                                    Number(event.target.value)
                                )
                            }
                        >
                            <option value={10}>
                                10 per page
                            </option>

                            <option value={20}>
                                20 per page
                            </option>

                            <option value={50}>
                                50 per page
                            </option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <LoadingState message="Loading incidents..." />
                ) : error && incidents.length === 0 ? (
                    <EmptyState
                        title="Unable to load incidents"
                        description="Please try refreshing the records."
                        actionLabel="Try again"
                        onAction={() =>
                            setRefreshCount(value => value + 1)
                        }
                    />
                ) : incidents.length === 0 ? (
                    <EmptyState
                        title={assignedOnly
                            ? "No matching assignments"
                            : "No matching incidents"}
                        description={assignedOnly
                            ? "Assigned incidents will appear here when available. You can also adjust your filters."
                            : "Try adjusting your search or filters."}
                        actionLabel="Clear filters"
                        onAction={clearFilters}
                    />
                ) : (
                    <>
                        <IncidentTable
                            incidents={incidents}
                            isAdmin={isAdmin}
                            isTechnician={isTechnician}
                            assignedOnly={assignedOnly}
                            userId={userId}
                        />

                        <Pagination
                            {...pagination}
                            onPageChange={changePage}
                        />
                    </>
                )}
            </section>
        </div>
    );
}