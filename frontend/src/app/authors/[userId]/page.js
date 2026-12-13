"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import PostCard from "@/components/PostCard";
import Pagination from "@/components/Pagination";

const PAGE_SIZE = 10;

function ListSkeleton() {
    return (
        <div className="mt-6 flex flex-col gap-4">
            {[0, 1].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded border bg-gray-100" />
            ))}
        </div>
    );
}

function AuthorInner() {
    const { userId } = useParams();
    const searchParams = useSearchParams();
    const page = Math.max(Number(searchParams.get("page")) || 0, 0);

    const [author, setAuthor] = useState(null);
    const [posts, setPosts] = useState(null);
    const [status, setStatus] = useState("loading"); // loading | ready | notFound | error

    useEffect(() => {
        let active = true;
        setStatus("loading");

        Promise.all([
            api(`/api/blog/authors/${userId}`),
            api(`/api/blog/authors/${userId}/posts?page=${page}&size=${PAGE_SIZE}`),
        ])
            .then(([authorData, postData]) => {
                if (!active) return;
                setAuthor(authorData);
                setPosts(postData);
                setStatus("ready");
            })
            .catch((err) => {
                if (active) setStatus(err.status === 404 ? "notFound" : "error");
            });

        return () => {
            active = false;
        };
    }, [userId, page]);

    if (status === "notFound") {
        return (
            <main className="mx-auto max-w-3xl px-4 py-6">
                <p className="text-gray-700">This author doesn&apos;t exist.</p>
                <Link href="/" className="mt-4 inline-block underline">Back to home</Link>
            </main>
        );
    }

    if (status === "error") {
        return (
            <main className="mx-auto max-w-3xl px-4 py-6">
                <p className="text-red-600">Could not load this author. Please try again.</p>
            </main>
        );
    }

    if (status === "loading" || !author) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-6">
                <ListSkeleton />
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-3xl px-4 py-6">
            <Link href="/" className="text-sm underline">← All posts</Link>

            <h1 className="mt-4 text-2xl font-semibold break-words">{author.fullName}</h1>
            <p className="mt-1 text-sm text-gray-600">
                {author.publishedPostCount} published {author.publishedPostCount === 1 ? "post" : "posts"}
            </p>

            {posts.items.length === 0 ? (
                <p className="mt-6 text-gray-500">No published posts yet.</p>
            ) : (
                <div className="mt-6 flex flex-col gap-4">
                    {posts.items.map((post) => (
                        <PostCard key={post.id} post={post} />
                    ))}
                </div>
            )}

            <Pagination
                page={posts.page}
                totalPages={posts.totalPages}
                makeHref={(n) => `/authors/${userId}?page=${n}`}
            />
        </main>
    );
}

export default function AuthorPage() {
    return (
        <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-6"><ListSkeleton /></main>}>
            <AuthorInner />
        </Suspense>
    );
}
