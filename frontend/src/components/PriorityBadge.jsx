import { getPriorityClass } from "../utils/formatters";

export default function PriorityBadge({ priority }) {
    const priorityClass = getPriorityClass(priority);

    return (
        <span className={`priority-badge priority-${priorityClass}`}>
            <span className="priority-indicator" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
            </span>
            {priority || "Unknown"}
        </span>
    );
}