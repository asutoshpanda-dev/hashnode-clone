"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, clearTokens, getTokens } from "@/lib/api";

export default function DashboardPage() {
    const router = useRouter();
    const [me, setMe] = useState(null);
    const [posts, setPosts] = useState([]);

    useEffect(() => {
        Promise.all([api("/api/me", { auth: true }), api("/api/posts/mine", { auth: true })])
            .then(([user, mine]) => {
                setMe(user);
                setPosts(mine);
            })
            .catch(() => {
                clearTokens();
                router.replace("/login");
            });
    }, [router]);

    async function handleLogout() {
        try {
            await api("/api/auth/logout", {
                method: "POST",
                body: { refreshToken: getTokens().refreshToken },
            });
        } catch {
            // Log out on this device even if the server call fails
        }
        clearTokens();
        router.push("/login");
    }

    if (!me) return <main className="p-6">Loading...</main>;

    return (
        <main className="mx-auto max-w-2xl px-4 py-6">
            <h1 className="text-2xl font-semibold">Welcome, {me.fullName}</h1>
            <p className="mt-2 text-gray-600">{me.email}</p>

            <div className="mt-8 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Your posts</h2>
                <Link href="/write" className="rounded bg-black px-3 py-2 text-white">New post</Link>
            </div>

            {posts.length === 0 ? (
                <p className="mt-4 text-gray-500">No posts yet. Write your first one.</p>
            ) : (
                <ul className="mt-4 flex flex-col gap-2">
                    {posts.map((post) => (
                        <li key={post.id} className="flex items-center justify-between gap-3 rounded border p-3">
                            <div className="min-w-0">
                                <p className="font-medium break-words">{post.title}</p>
                                <p className="text-sm text-gray-500">{post.status === "PUBLISHED" ? "Published" : "Draft"}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-3 text-sm">
                                {post.status === "PUBLISHED" && (
                                    <Link href={`/posts/${post.slug}`} className="underline">View</Link>
                                )}
                                <Link href={`/write/${post.id}`} className="underline">Edit</Link>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <button onClick={handleLogout} className="mt-8 rounded border px-3 py-2">
                Log out
            </button>
        </main>
    );
}
