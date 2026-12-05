export default function LoadingState({
    message = "Loading...",
    fullPage = false
}) {
    return (
        <div
            className={`loading-state ${fullPage ? "loading-full-page" : ""}`}
            role="status"
            aria-live="polite"
        >
            <div
                className="loading-spinner"
                aria-hidden="true"
            />

            <p>{message}</p>
        </div>
    );
}