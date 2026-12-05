import { NavLink, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { formatRole, getInitials } from "../utils/formatters";
import logo from "../assets/logo.svg";

export function LayoutIcon({ name, size = 20 }) {
    const icons = {
        dashboard: (
            <>
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
            </>
        ),
        ticket: (
            <>
                <path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4Z" />
                <path d="M14 5v2m0 3v4m0 3v2" />
            </>
        ),
        plus: (
            <>
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="M12 8v8M8 12h8" />
            </>
        ),
        assigned: (
            <>
                <rect x="5" y="4" width="14" height="17" rx="2" />
                <path d="M9 4V2h6v2M8 13l3 3 5-6" />
            </>
        ),
        users: (
            <>
                <circle cx="9" cy="7" r="3" />
                <path d="M3 21v-3a6 6 0 0 1 12 0v3" />
                <path d="M16 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v2" />
            </>
        ),
        categories: (
            <>
                <path d="M3 5h7l2 3h9v12H3Z" />
                <path d="M3 8h9" />
            </>
        ),
        bell: (
            <>
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
            </>
        ),
        profile: (
            <>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
            </>
        ),
        settings: (
            <>
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
                <circle cx="12" cy="12" r="8" />
            </>
        ),
        logout: (
            <path d="M10 4H4v16h6M10 12h11m-4-4 4 4-4 4" />
        ),
        menu: (
            <path d="M3 6h18M3 12h18M3 18h18" />
        ),
        close: (
            <path d="m6 6 12 12M6 18 18 6" />
        ),
        chevron: (
            <path d="m9 18 6-6-6-6" />
        ),
        headset: (
            <>
                <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
                <rect x="3" y="11" width="4" height="7" rx="2" />
                <rect x="17" y="11" width="4" height="7" rx="2" />
                <path d="M19 18c0 3-3 3-7 3" />
            </>
        )
    };

    return (
        <svg
            width={size}
            height={size}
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

const administratorSections = [
    {
        title: "Operations",
        items: [
            {
                label: "Dashboard",
                path: "/dashboard",
                icon: "dashboard"
            },
            {
                label: "All Incidents",
                path: "/incidents",
                icon: "ticket"
            },
            {
                label: "Report Incident",
                path: "/report-incident",
                icon: "plus"
            }
        ]
    },
    {
        title: "Administration",
        items: [
            {
                label: "User Management",
                path: "/users",
                icon: "users"
            },
            {
                label: "Categories",
                path: "/categories",
                icon: "categories"
            }
        ]
    }
];

const technicianSections = [
    {
        title: "My Workspace",
        items: [
            {
                label: "My Dashboard",
                path: "/dashboard",
                icon: "dashboard"
            },
            {
                label: "My Assignments",
                path: "/assigned-incidents",
                icon: "assigned"
            }
        ]
    },
    {
        title: "Personal Support",
        items: [
            {
                label: "My Incidents",
                path: "/incidents",
                icon: "ticket"
            },
            {
                label: "Report Incident",
                path: "/report-incident",
                icon: "plus"
            }
        ]
    }
];

const studentSections = [
    {
        title: "Student Support",
        items: [
            {
                label: "My Dashboard",
                path: "/dashboard",
                icon: "dashboard"
            },
            {
                label: "My Incidents",
                path: "/incidents",
                icon: "ticket"
            },
            {
                label: "Report Incident",
                path: "/report-incident",
                icon: "plus"
            }
        ]
    }
];

const accountItems = [
    {
        label: "Notifications",
        path: "/notifications",
        icon: "bell"
    },
    {
        label: "My Profile",
        path: "/profile",
        icon: "profile"
    },
    {
        label: "Settings",
        path: "/settings",
        icon: "settings"
    }
];

const portalDetails = {
    admin: {
        label: "ADMINISTRATOR PORTAL",
        supportTitle: "IT Administration",
        supportDescription: "Campus service management",
        sections: administratorSections
    },
    technician: {
        label: "TECHNICIAN PORTAL",
        supportTitle: "Technical Support",
        supportDescription: "Investigation and resolution",
        sections: technicianSections
    },
    user: {
        label: "STUDENT PORTAL",
        supportTitle: "Campus IT Support",
        supportDescription: "Student assistance centre",
        sections: studentSections
    }
};

function NavigationItem({ item, onClose }) {
    return (
        <NavLink
            to={item.path}
            end={item.end}
            onClick={onClose}
            className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
            }
        >
            <LayoutIcon name={item.icon} />
            <span>{item.label}</span>
        </NavLink>
    );
}

function NavigationSection({ title, items, onClose }) {
    return (
        <div className="sidebar-section">
            <p className="sidebar-section-label">
                {title}
            </p>

            {items.map(item => (
                <NavigationItem
                    key={item.path}
                    item={item}
                    onClose={onClose}
                />
            ))}
        </div>
    );
}

export default function Sidebar({ isOpen, onClose }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const role = user?.role || "user";

    const portal =
        portalDetails[role] || portalDetails.user;

    function handleLogout() {
        logout();
        onClose?.();

        navigate("/login", {
            replace: true,
            state: null
        });
    }

    return (
        <aside
            id="app-sidebar"
            className={`sidebar sidebar-${role} ${
                isOpen ? "sidebar-open" : ""
            }`}
        >
            <div className="sidebar-brand">
                <img
                    src={logo}
                    className="brand-logo"
                    alt=""
                />

                <div className="brand-text">
                    <strong>CampusDesk</strong>
                    <span>{portal.label}</span>
                </div>

                <button
                    type="button"
                    className="sidebar-close"
                    onClick={onClose}
                    aria-label="Close navigation"
                >
                    <LayoutIcon name="close" />
                </button>
            </div>

            <nav
                className="sidebar-navigation"
                aria-label={`${formatRole(role)} navigation`}
            >
                {portal.sections.map(section => (
                    <NavigationSection
                        key={section.title}
                        title={section.title}
                        items={section.items}
                        onClose={onClose}
                    />
                ))}

                <NavigationSection
                    title="Account"
                    items={accountItems}
                    onClose={onClose}
                />
            </nav>

            <div className="sidebar-bottom">
                <div className="sidebar-support">
                    <LayoutIcon
                        name="headset"
                        size={23}
                    />

                    <div>
                        <strong>
                            {portal.supportTitle}
                        </strong>

                        <span>
                            {portal.supportDescription}
                        </span>
                    </div>
                </div>

                <div className="sidebar-account">
                    <div className="sidebar-avatar">
                        {getInitials(user?.fullName)}
                    </div>

                    <div className="sidebar-account-info">
                        <strong>
                            {user?.fullName}
                        </strong>

                        <span>
                            {role === "user"
                                ? "Student"
                                : formatRole(role)}
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    className="sidebar-logout"
                    onClick={handleLogout}
                >
                    <LayoutIcon name="logout" />
                    <span>Sign out</span>
                </button>
            </div>
        </aside>
    );
}