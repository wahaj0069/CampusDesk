export default function Pagination({
    page = 1,
    totalPages = 1,
    total = 0,
    limit = 10,
    onPageChange
}) {
    if (total === 0) {
        return null;
    }

    const firstRecord = (page - 1) * limit + 1;
    const lastRecord = Math.min(page * limit, total);

    const pages = [];

    for (let number = 1; number <= totalPages; number++) {
        if (
            number === 1 ||
            number === totalPages ||
            Math.abs(number - page) <= 2
        ) {
            pages.push(number);
        } else if (pages[pages.length - 1] !== "...") {
            pages.push("...");
        }
    }

    return (
        <div className="pagination">
            <div className="pagination-info">
                Showing {firstRecord}–{lastRecord} of {total} records
            </div>

            <nav
                className="pagination-controls"
                aria-label="Pagination"
            >
                <button
                    type="button"
                    className="pagination-button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    aria-label="Previous page"
                >
                    ‹
                </button>

                {pages.map((number, index) =>
                    number === "..." ? (
                        <span
                            className="pagination-ellipsis"
                            key={`ellipsis-${index}`}
                        >
                            ...
                        </span>
                    ) : (
                        <button
                            type="button"
                            key={number}
                            className={`pagination-button ${
                                page === number ? "active" : ""
                            }`}
                            aria-current={
                                page === number ? "page" : undefined
                            }
                            aria-label={`Page ${number}`}
                            onClick={() => onPageChange(number)}
                        >
                            {number}
                        </button>
                    )
                )}

                <button
                    type="button"
                    className="pagination-button"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    aria-label="Next page"
                >
                    ›
                </button>
            </nav>
        </div>
    );
}