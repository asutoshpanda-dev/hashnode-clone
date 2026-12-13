import Link from "next/link";

// Previous and Next links. makeHref(n) builds the URL for page n (starts at 0).
export default function Pagination({ page, totalPages, makeHref }) {
    if (totalPages <= 1) return null;

    return (
        <nav className="mt-14 flex items-center justify-between gap-4 border-t pt-6 text-lg font-bold [border-color:var(--rule,#bae6fd)] [color:var(--soft,#0c4a6e)]">
            {page > 0 ? (
                <Link
                    href={makeHref(page - 1)}
                    className="underline underline-offset-4 hover:[color:var(--hover,#0369a1)]"
                >
                    Previous
                </Link>
            ) : (
                <span />
            )}
            <span className="font-semibold">Page {page + 1} of {totalPages}</span>
            {page + 1 < totalPages ? (
                <Link
                    href={makeHref(page + 1)}
                    className="underline underline-offset-4 hover:[color:var(--hover,#0369a1)]"
                >
                    Next
                </Link>
            ) : (
                <span />
            )}
        </nav>
    );
}
