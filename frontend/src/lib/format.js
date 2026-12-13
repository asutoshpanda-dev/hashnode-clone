// Shows dates like "Dec 13, 2026". The API sends LocalDateTime strings, so the first 19 characters are the date and time.
export function formatDate(value) {
    if (!value) return "";
    return new Date(value.slice(0, 19)).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}
