import { getStatusClass } from "../utils/formatters";

export default function StatusBadge({ status }) {
    const statusClass = getStatusClass(status);

    return (
        <span className={`status-badge status-${statusClass}`}>
            <span
                className="status-dot"
                aria-hidden="true"
            />
            {status || "Unknown"}
        </span>
    );
}