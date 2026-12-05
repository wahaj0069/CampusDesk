export default function EmptyState({
    title = "No records found",
    description = "There is nothing to display at the moment.",
    actionLabel,
    onAction
}) {
    return (
        <div className="empty-state">
            <div
                className="empty-state-icon"
                aria-hidden="true"
            >
                <svg
                    width="44"
                    height="44"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <rect
                        x="3"
                        y="3"
                        width="18"
                        height="18"
                        rx="3"
                    />

                    <path d="M3 14h5l2 3h4l2-3h5" />
                    <path d="M8 8h8" />
                    <path d="M10 11h4" />
                </svg>
            </div>

            <h3>{title}</h3>

            <p>{description}</p>

            {actionLabel && onAction && (
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onAction}
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}