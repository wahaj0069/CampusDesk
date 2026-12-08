export function formatDate(value) {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

export function formatDateTime(value) {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

export function formatRole(role) {
    const roles = {
        admin: "Administrator",
        technician: "Technician",
        user: "Standard User"
    };

    return roles[role] || "Unknown";
}

export function getInitials(name) {
    if (!name || !name.trim()) {
        return "U";
    }

    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");
}

export function formatRelativeTime(value) {
    if (!value) {
        return "—";
    }

    const timestamp = new Date(value).getTime();

    if (Number.isNaN(timestamp)) {
        return "—";
    }

    const seconds = Math.max(
        0,
        Math.floor((Date.now() - timestamp) / 1000)
    );

    if (seconds < 60) {
        return "Just now";
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} min ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours}h ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 7) {
        return `${days}d ago`;
    }

    return formatDate(value);
}

export function formatNumber(value) {
    return Number(value || 0).toLocaleString("en-GB");
}

export function formatDuration(hours) {
    const value = Number(hours);

    if (!Number.isFinite(value) || value < 0) {
        return "—";
    }

    if (value < 1) {
        return `${Math.round(value * 60)} min`;
    }

    if (value < 24) {
        return `${value.toFixed(1)} hrs`;
    }

    return `${(value / 24).toFixed(1)} days`;
}

export function getStatusClass(status) {
    const classes = {
        Open: "open",
        "In Progress": "in-progress",
        Resolved: "resolved",
        Closed: "closed"
    };

    return classes[status] || "unknown";
}

export function getPriorityClass(priority) {
    const classes = {
        Low: "low",
        Medium: "medium",
        High: "high",
        Critical: "critical"
    };

    return classes[priority] || "unknown";
}