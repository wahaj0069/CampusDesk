import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import notificationService from "../services/notificationService";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import StatusBadge from "../components/StatusBadge";
import {
    formatDateTime,
    formatRelativeTime
} from "../utils/formatters";

function NotificationIcon({ unread }) {
    return (
        <div
            className={`notification-icon ${
                unread ? "notification-icon-unread" : ""
            }`}
        >
            <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
            </svg>
        </div>
    );
}

export default function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [filter, setFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [refreshCount, setRefreshCount] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadNotifications() {
            setLoading(true);
            setError("");

            try {
                const data = await notificationService.getAll(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setNotifications(data.notifications || []);
                    setUnreadCount(data.unreadCount || 0);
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

        loadNotifications();

        return () => controller.abort();
    }, [refreshCount]);

    const visibleNotifications = notifications.filter(
        notification => {
            if (filter === "unread") {
                return !notification.readAt;
            }

            if (filter === "read") {
                return Boolean(notification.readAt);
            }

            return true;
        }
    );

    async function handleMarkAsRead(id) {
        setUpdating(id);
        setError("");
        setSuccess("");

        try {
            await notificationService.markAsRead(id);

            setNotifications(previous =>
                previous.map(notification =>
                    notification._id === id
                        ? {
                            ...notification,
                            readAt: new Date().toISOString()
                        }
                        : notification
                )
            );

            setUnreadCount(previous =>
                Math.max(0, previous - 1)
            );

            setRefreshCount(value => value + 1);
        } catch (error) {
            setError(error.message);
        } finally {
            setUpdating(null);
        }
    }

    async function handleMarkAllAsRead() {
        setUpdating("all");
        setError("");
        setSuccess("");

        try {
            await notificationService.markAllAsRead();

            const readAt = new Date().toISOString();

            setNotifications(previous =>
                previous.map(notification => ({
                    ...notification,
                    readAt: notification.readAt || readAt
                }))
            );

            setUnreadCount(0);

            setSuccess(
                "All notifications have been marked as read."
            );

            setRefreshCount(value => value + 1);
        } catch (error) {
            setError(error.message);
        } finally {
            setUpdating(null);
        }
    }

    return (
        <div className="page notifications-page">
            <div className="page-heading">
                <div>
                    <span className="page-eyebrow">
                        YOUR WORKSPACE
                    </span>

                    <h1>Notifications</h1>

                    <p>
                        Stay informed about incident assignments,
                        progress updates and resolutions.
                    </p>
                </div>

                <div className="page-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={loading || Boolean(updating)}
                        onClick={() =>
                            setRefreshCount(value => value + 1)
                        }
                    >
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={
                            loading ||
                            Boolean(updating) ||
                            unreadCount === 0
                        }
                        onClick={handleMarkAllAsRead}
                    >
                        {updating === "all"
                            ? "Updating..."
                            : "Mark all as read"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="alert alert-error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <div className="notification-summary">
                <div className="notification-summary-icon">
                    <NotificationIcon unread={unreadCount > 0} />
                </div>

                <div>
                    <h2>
                        {unreadCount === 0
                            ? "You're all caught up"
                            : `${unreadCount} unread ${
                                unreadCount === 1
                                    ? "notification"
                                    : "notifications"
                            }`}
                    </h2>

                    <p>
                        Your latest service desk updates appear below.
                    </p>
                </div>
            </div>

            <section className="content-card">
                <div className="card-heading">
                    <div>
                        <h2>Notification centre</h2>

                        <p>
                            Showing up to 50 recent notifications
                        </p>
                    </div>
                </div>

                <div
                    className="notification-tabs"
                    role="group"
                    aria-label="Filter notifications"
                >
                    <button
                        type="button"
                        className={`notification-tab ${
                            filter === "all" ? "active" : ""
                        }`}
                        aria-pressed={filter === "all"}
                        onClick={() => setFilter("all")}
                    >
                        All
                    </button>

                    <button
                        type="button"
                        className={`notification-tab ${
                            filter === "unread" ? "active" : ""
                        }`}
                        aria-pressed={filter === "unread"}
                        onClick={() => setFilter("unread")}
                    >
                        Unread

                        {unreadCount > 0 && (
                            <span>{unreadCount}</span>
                        )}
                    </button>

                    <button
                        type="button"
                        className={`notification-tab ${
                            filter === "read" ? "active" : ""
                        }`}
                        aria-pressed={filter === "read"}
                        onClick={() => setFilter("read")}
                    >
                        Read
                    </button>
                </div>

                {loading ? (
                    <LoadingState message="Loading notifications..." />
                ) : visibleNotifications.length === 0 ? (
                    <EmptyState
                        title={
                            error
                                ? "Unable to load notifications"
                                : filter === "unread"
                                    ? "No unread notifications"
                                    : "No notifications"
                        }
                        description={
                            error
                                ? "Try refreshing the notification centre."
                                : "There are no matching notifications to display."
                        }
                        actionLabel={error ? "Retry" : undefined}
                        onAction={() =>
                            setRefreshCount(value => value + 1)
                        }
                    />
                ) : (
                    <div className="notification-list">
                        {visibleNotifications.map(notification => {
                            const unread = !notification.readAt;

                            const incidentId =
                                notification.incident?._id;

                            return (
                                <article
                                    key={notification._id}
                                    className={`notification-item ${
                                        unread
                                            ? "notification-unread"
                                            : ""
                                    }`}
                                >
                                    <NotificationIcon unread={unread} />

                                    <div className="notification-content">
                                        <div className="notification-heading">
                                            <h3>
                                                {notification.title}
                                            </h3>

                                            {unread && (
                                                <span
                                                    className="unread-dot"
                                                    aria-label="Unread notification"
                                                />
                                            )}
                                        </div>

                                        <p>{notification.message}</p>

                                        {incidentId && (
                                            <div className="notification-incident">
                                                <Link
                                                    className="ticket-link"
                                                    to={`/incidents/${incidentId}`}
                                                >
                                                    {
                                                        notification.incident
                                                            .ticketNumber
                                                    }
                                                </Link>

                                                {notification.incident.status && (
                                                    <StatusBadge
                                                        status={
                                                            notification.incident
                                                                .status
                                                        }
                                                    />
                                                )}
                                            </div>
                                        )}

                                        <time
                                            className="notification-time"
                                            dateTime={
                                                notification.createdAt
                                            }
                                            title={formatDateTime(
                                                notification.createdAt
                                            )}
                                        >
                                            {formatRelativeTime(
                                                notification.createdAt
                                            )}
                                        </time>
                                    </div>

                                    <div className="notification-actions">
                                        {unread ? (
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-small"
                                                disabled={
                                                    Boolean(updating) ||
                                                    loading
                                                }
                                                onClick={() =>
                                                    handleMarkAsRead(
                                                        notification._id
                                                    )
                                                }
                                            >
                                                {updating === notification._id
                                                    ? "Updating..."
                                                    : "Mark as read"}
                                            </button>
                                        ) : (
                                            <span className="notification-read-label">
                                                Read
                                            </span>
                                        )}

                                        {incidentId && (
                                            <Link
                                                className="btn btn-text btn-small"
                                                to={`/incidents/${incidentId}`}
                                            >
                                                View incident
                                            </Link>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}