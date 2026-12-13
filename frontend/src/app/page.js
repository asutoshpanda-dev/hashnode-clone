"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import PostCard from "@/components/PostCard";
import Pagination from "@/components/Pagination";

const PAGE_SIZE = 10;

// Day and night are the two states of the sun/moon button.
// Each theme sets the sky and every colour the page reads from.
const THEMES = {
    day: {
        sky: "linear-gradient(180deg, #0369a1 0%, #0ea5e9 14%, #7dd3fc 34%, #e0f2fe 58%, #f8fcff 78%)",
        nav: "#0369a1",
        ink: "#082f49",
        soft: "#0c4a6e",
        body: "#334155",
        meta: "#075985",
        hover: "#0369a1",
        rule: "#bae6fd",
        field: "#ffffff",
        fieldText: "#082f49",
        fieldBorder: "#7dd3fc",
        button: "#0369a1",
        buttonHover: "#075985",
        buttonText: "#ffffff",
        danger: "#991b1b",
        skeleton: "#bae6fd",
        toggle: "#fef3c7",
        glow: "0 0 60px 25px rgba(254, 240, 138, 0.7)",
    },
    night: {
        sky: "linear-gradient(180deg, #020617 0%, #0b1a3b 30%, #172554 62%, #0f172a 100%)",
        nav: "#0f172a",
        ink: "#e0f2fe",
        soft: "#bae6fd",
        body: "#cbd5e1",
        meta: "#7dd3fc",
        hover: "#7dd3fc",
        rule: "#1e3a5f",
        field: "#0f172a",
        fieldText: "#e0f2fe",
        fieldBorder: "#334e7a",
        button: "#0ea5e9",
        buttonHover: "#38bdf8",
        buttonText: "#020617",
        danger: "#fca5a5",
        skeleton: "#1e3a5f",
        toggle: "#1e293b",
        glow: "0 0 50px 20px rgba(186, 230, 253, 0.25)",
    },
};

// Turns a theme into CSS variables, so the page and the components inside it share the same colours
function themeStyle(theme) {
    return {
        background: theme.sky,
        "--ink": theme.ink,
        "--soft": theme.soft,
        "--body": theme.body,
        "--meta": theme.meta,
        "--hover": theme.hover,
        "--rule": theme.rule,
        "--field": theme.field,
        "--field-text": theme.fieldText,
        "--field-border": theme.fieldBorder,
        "--button": theme.button,
        "--button-hover": theme.buttonHover,
        "--button-text": theme.buttonText,
        "--danger": theme.danger,
        "--skeleton": theme.skeleton,
    };
}

const inputClass =
    "w-full rounded-xl border-2 px-4 py-3 text-lg placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-sky-300 [background-color:var(--field,#ffffff)] [color:var(--field-text,#082f49)] [border-color:var(--field-border,#7dd3fc)] focus:[border-color:var(--button,#0369a1)]";

function SunIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden="true">
            <circle cx="12" cy="12" r="4.5" fill="#fbbf24" />
            <path
                d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
            />
        </svg>
    );
}

function MoonIcon() {
    return (
        <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="#e0f2fe" />
        </svg>
    );
}

// Page frame: the sky, in the current theme
function SkyFrame({ theme, children }) {
    return (
        <div className="relative min-h-screen overflow-hidden" style={themeStyle(theme)}>
            <main className="relative mx-auto max-w-2xl px-5 pb-24 pt-8 sm:pt-12 [color:var(--ink,#082f49)]">
                {children}
            </main>
        </div>
    );
}

// Builds the home page URL, so filters and pages can be shared as links
function feedHref({ tag, q, page }) {
    const query = new URLSearchParams();
    if (tag) query.set("tag", tag);
    if (q) query.set("q", q);
    if (page) query.set("page", String(page));
    const qs = query.toString();
    return qs ? `/?${qs}` : "/";
}

function FeedSkeleton() {
    return (
        <div className="mt-12 space-y-10">
            <p className="sr-only">Loading posts</p>
            {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-3 motion-safe:animate-pulse">
                    <div className="h-9 w-3/4 rounded [background-color:var(--skeleton,#bae6fd)]" />
                    <div className="h-5 w-full rounded [background-color:var(--skeleton,#bae6fd)]" />
                    <div className="h-5 w-1/2 rounded [background-color:var(--skeleton,#bae6fd)]" />
                </div>
            ))}
        </div>
    );
}

function Feed({ theme, night, onToggle }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const tag = (searchParams.get("tag") ?? "").toLowerCase();
    const q = searchParams.get("q") ?? "";
    const page = Math.max(Number(searchParams.get("page")) || 0, 0);

    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [draftTag, setDraftTag] = useState(tag);
    const [draftQ, setDraftQ] = useState(q);

    // Keep the search boxes in step when the URL changes, for example after clicking a tag
    useEffect(() => {
        setDraftTag(tag);
        setDraftQ(q);
    }, [tag, q]);

    useEffect(() => {
        let active = true;
        setData(null);
        setError("");

        const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) });
        if (tag) query.set("tag", tag);
        if (q) query.set("q", q);

        api(`/api/blog/posts?${query}`)
            .then((result) => {
                if (active) setData(result);
            })
            .catch(() => {
                if (active) setError("Could not load posts. Please try again.");
            });

        return () => {
            active = false;
        };
    }, [tag, q, page]);

    function applyFilters(event) {
        event.preventDefault();
        router.push(feedHref({ tag: draftTag.trim().toLowerCase(), q: draftQ.trim(), page: 0 }));
    }

    const filtered = Boolean(tag || q);

    return (
        <SkyFrame theme={theme}>
            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={onToggle}
                    aria-pressed={night}
                    aria-label="Night mode"
                    title={night ? "Switch to day" : "Switch to night"}
                    className="flex h-20 w-20 items-center justify-center rounded-full hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300 motion-safe:transition-transform"
                    style={{ background: theme.toggle, boxShadow: theme.glow }}
                >
                    {night ? <MoonIcon /> : <SunIcon />}
                </button>
            </div>

            <header className="mt-6">
                <h1 className="text-5xl font-black leading-[1.05] tracking-tight [color:var(--ink,#082f49)] sm:text-7xl">
                    Stories written under open skies
                </h1>
                <p className="mt-5 max-w-xl text-xl font-medium leading-relaxed [color:var(--soft,#0c4a6e)]">
                    Read what writers are publishing today, or search by title or tag.
                </p>
            </header>

            <form onSubmit={applyFilters} className="mt-10 flex flex-col gap-3 sm:flex-row">
                <input
                    className={`${inputClass} sm:flex-1`}
                    placeholder="Search titles"
                    maxLength={100}
                    value={draftQ}
                    onChange={(event) => setDraftQ(event.target.value)}
                />
                <input
                    className={`${inputClass} sm:w-48`}
                    placeholder="Tag, e.g. java"
                    maxLength={30}
                    value={draftTag}
                    onChange={(event) => setDraftTag(event.target.value)}
                />
                <button
                    type="submit"
                    className="rounded-xl px-7 py-3 text-lg font-bold [background-color:var(--button,#0369a1)] [color:var(--button-text,#ffffff)] hover:[background-color:var(--button-hover,#075985)]"
                >
                    Search
                </button>
            </form>

            {filtered && (
                <p className="mt-5 text-lg font-semibold [color:var(--ink,#082f49)]">
                    Showing
                    {tag && <> tag <strong>#{tag}</strong></>}
                    {tag && q && " and"}
                    {q && <> titles matching <strong>{q}</strong></>}.{" "}
                    <Link href="/" className="font-bold underline underline-offset-4">Clear filters</Link>
                </p>
            )}

            {error && <p className="mt-12 text-lg font-bold [color:var(--danger,#991b1b)]">{error}</p>}
            {!error && !data && <FeedSkeleton />}

            {data && data.items.length === 0 && (
                <p className="mt-12 text-xl font-semibold [color:var(--soft,#0c4a6e)]">
                    {filtered
                        ? "No posts match these filters. Try a different search."
                        : "No posts yet. Be the first to write one."}
                </p>
            )}

            {data && data.items.length > 0 && (
                <div className="mt-12 border-t [border-color:var(--rule,#bae6fd)]">
                    {data.items.map((post) => (
                        <PostCard key={post.id} post={post} />
                    ))}
                </div>
            )}

            {data && (
                <Pagination
                    page={data.page}
                    totalPages={data.totalPages}
                    makeHref={(n) => feedHref({ tag, q, page: n })}
                />
            )}
        </SkyFrame>
    );
}

export default function HomePage() {
    const [night, setNight] = useState(false);
    const theme = night ? THEMES.night : THEMES.day;

    // The top bar sits outside this page, so it reads its colour from the root element
    useEffect(() => {
        const root = document.documentElement;
        root.style.setProperty("--nav-bg", theme.nav);
        return () => root.style.removeProperty("--nav-bg");
    }, [theme.nav]);

    return (
        <Suspense fallback={<SkyFrame theme={theme}><FeedSkeleton /></SkyFrame>}>
            <Feed theme={theme} night={night} onToggle={() => setNight((value) => !value)} />
        </Suspense>
    );
}
