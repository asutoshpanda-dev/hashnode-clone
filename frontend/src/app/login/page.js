"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { afterAuthPath, api, saveTokens } from "@/lib/api";
const inputClass = "rounded border bg-white px-3 py-2 text-black";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setLoading(true);
        try {
            const tokens = await api("/api/auth/login", { method: "POST", body: { email, password } });
            saveTokens(tokens);
            router.push(afterAuthPath());
        } catch (err) {
            setError(err.status === 401 ? "Invalid email or password." : "Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
            <h1 className="text-2xl font-semibold">Log in</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input className={inputClass} type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <input className={inputClass} type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={loading} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
                    {loading ? "Logging in..." : "Log in"}
                </button>
            </form>
            <p className="text-sm">
                No account yet? <Link href="/signup" className="underline">Sign up</Link>
            </p>
        </main>
    );
}