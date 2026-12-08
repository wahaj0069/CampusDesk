function escapeValue(value) {
    let text = value == null ? "" : String(value);

    if (
        typeof value === "string" &&
        /^[\s]*[=+\-@]/.test(text)
    ) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

export function exportCsv(filename, columns, rows) {
    const headings = columns
        .map(column => escapeValue(column.label))
        .join(",");

    const records = rows.map(row =>
        columns.map(column => {
            const value = typeof column.value === "function"
                ? column.value(row)
                : row[column.key];

            return escapeValue(value);
        }).join(",")
    );

    const content = [headings, ...records].join("\r\n");

    const blob = new Blob(["\uFEFF", content], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename.endsWith(".csv")
        ? filename
        : `${filename}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default exportCsv;