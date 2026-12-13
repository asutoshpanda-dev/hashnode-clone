"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getTokens } from "@/lib/api";

// Top bar. Its colour comes from --nav-bg, which the home page sets for day and night.
// It re-checks login state on every page change.
export default function NavBar() {
    const pathname = usePathname();
    const [loggedIn, setLoggedIn] = useState(false);

    useEffect(() => {
        setLoggedIn(Boolean(getTokens()?.accessToken));
    }, [pathname]);

    return (
        <header className="text-white [background-color:var(--nav-bg,#0369a1)]">
            <nav className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-5">
                <Link href="/" className="text-xl font-black tracking-tight sm:text-2xl">
                    Hashnode Clone
                </Link>
                <div className="flex items-center gap-4 text-base font-bold">
                    {loggedIn ? (
                        <>
                            <Link href="/write" className="underline-offset-4 hover:underline">Write</Link>
                            <Link href="/dashboard" className="underline-offset-4 hover:underline">Dashboard</Link>
                        </>
                    ) : (
                        <>
                            <Link href="/login" className="underline-offset-4 hover:underline">Log in</Link>
                            <Link href="/signup" className="rounded-lg bg-white px-4 py-2 text-sky-800 hover:bg-sky-100">
                                Sign up
                            </Link>
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
}
