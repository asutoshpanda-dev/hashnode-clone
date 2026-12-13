"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, saveTokens } from "@/lib/api";

const inputClass = "rounded border bg-white px-3 py-2 text-black";

export default function SignupPage() {
    const router = useRouter();
    const [form, setForm] = useState({ fullName: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function updateField(event) {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setLoading(true);
        try {
            await api("/api/auth/signup", { method: "POST", body: form });
            // Log in straight away so the user doesn't have to type the password again
            const tokens = await api("/api/auth/login", {
                method: "POST",
                body: { email: form.email, password: form.password },
            });
            saveTokens(tokens);
            router.push("/dashboard");
        } catch (err) {
            if (err.status === 409) setError("This email is already registered.");
            else if (err.status === 400) setError("Check your details. The password needs at least 8 characters.");
            else setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
            <h1 className="text-2xl font-semibold">Create your account</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input className={inputClass} name="fullName" placeholder="Your name" required value={form.fullName} onChange={updateField} />
                <input className={inputClass} name="email" type="email" placeholder="Email" required value={form.email} onChange={updateField} />
                <input className={inputClass} name="password" type="password" placeholder="Password (8+ characters)" required value={form.password} onChange={updateField} />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={loading} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
                    {loading ? "Creating..." : "Sign up"}
                </button>
            </form>
            <p className="text-sm">
                Already have an account? <Link href="/login" className="underline">Log in</Link>
            </p>
        </main>
    );
}
