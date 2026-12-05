import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import notificationService from "../services/notificationService";
import { formatRole, getInitials } from "../utils/formatters";
import { LayoutIcon } from "./Sidebar";

const pageTitles = {
    "/dashboard": "Dashboard",
    "/incidents": "Incidents",
    "/report-incident": "Report Incident",
    "/assigned-incidents": "Assigned Incidents",
    "/users": "User Management",
    "/categories": "Categories",
    "/notifications": "Notifications",
    "/profile": "My Profile",
    "/settings": "Settings"
};

export default function Header({
    onMenuClick,
    sidebarOpen
}) {
    const { user } = useAuth();
    const location = useLocation();

    const [unreadCount, setUnreadCount] = useState(0);

    const title = location.pathname.startsWith("/incidents/")
        ? "Incident Details"
        : pageTitles[location.pathname] || "Workspace";

    useEffect(() => {
        if (!user?.id) {
            return;
        }

        const controller = new AbortController();

        async function loadNotifications() {
            try {
                const data = await notificationService.getAll(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setUnreadCount(data.unreadCount || 0);
                }
            } catch (error) {
                if (error.name === "AbortError") {
                    return;
                }

                if (!controller.signal.aborted) {
                    setUnreadCount(0);
                }
            }
        }

        loadNotifications();

        const interval = setInterval(
            loadNotifications,
            30000
        );

        return () => {
            controller.abort();
            clearInterval(interval);
        };
    }, [user?.id, location.pathname]);

    const today = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    return (
        <header className="app-header">
            <div className="header-left">
                <button
                    type="button"
                    className="header-menu-button"
                    onClick={onMenuClick}
                    aria-label="Toggle navigation"
                    aria-expanded={sidebarOpen}
                    aria-controls="app-sidebar"
                >
                    <LayoutIcon name="menu" size={23} />
                </button>

                <nav
                    className="header-breadcrumb"
                    aria-label="Breadcrumb"
                >
                    <Link to="/dashboard">
                        Workspace
                    </Link>

                    <LayoutIcon name="chevron" size={15} />

                    <span aria-current="page">
                        {title}
                    </span>
                </nav>
            </div>

            <div className="header-right">
                <span className="header-date">
                    {today}
                </span>

                <Link
                    to="/notifications"
                    className="header-notification"
                    aria-label={`${unreadCount} unread notifications`}
                >
                    <LayoutIcon name="bell" size={22} />

                    {unreadCount > 0 && (
                        <span className="notification-count">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Link>

                <div className="header-divider" />

                <Link
                    to="/profile"
                    className="header-profile"
                >
                    <div className="header-avatar">
                        {getInitials(user?.fullName)}
                    </div>

                    <div className="header-user-info">
                        <strong>{user?.fullName}</strong>
                        <span>{formatRole(user?.role)}</span>
                    </div>

                    <LayoutIcon name="chevron" size={16} />
                </Link>
            </div>
        </header>
    );
}