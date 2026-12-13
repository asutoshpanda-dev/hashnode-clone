"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, getTokens } from "@/lib/api";
import { formatDate } from "@/lib/format";

const inputClass = "w-full rounded border bg-white px-3 py-2 text-black";

function PostSkeleton() {
    return <div className="h-64 animate-pulse rounded bg-gray-100" />;
}

function PostInner() {
    const { slug } = useParams();
    const [post, setPost] = useState(null);
    const [comments, setComments] = useState([]);
    const [loggedIn, setLoggedIn] = useState(false);
    const [me, setMe] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [commentBody, setCommentBody] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    // Tokens are read in an effect, not during render, because they live in localStorage
    useEffect(() => {
        const hasToken = Boolean(getTokens()?.accessToken);
        setLoggedIn(hasToken);
        if (hasToken) {
            api("/api/me", { auth: true }).then(setMe).catch(() => setMe(null));
        }
    }, []);

    // Logged-in visitors send their token so the post can show "liked by you"
    useEffect(() => {
        let active = true;
        const hasToken = Boolean(getTokens()?.accessToken);
        setError("");

        Promise.all([
            api(`/api/blog/posts/${slug}`, { auth: hasToken }),
            api(`/api/blog/posts/${slug}/comments`),
        ])
            .then(([postData, commentData]) => {
                if (!active) return;
                setNotFound(false);
                setPost(postData);
                setComments(commentData);
            })
            .catch((err) => {
                if (!active) return;
                if (err.status === 404) {
                    setNotFound(true);
                } else {
                    setError("Could not load this post. Please try again.");
                }
            });

        return () => {
            active = false;
        };
    }, [slug, reloadKey]);

    // Runs an action, then reloads the post and comments. Returns true when it worked.
    async function runAction(action, failureMessage) {
        setBusy(true);
        setError("");
        try {
            await action();
            setReloadKey((key) => key + 1);
            return true;
        } catch (err) {
            setError(typeof failureMessage === "function" ? failureMessage(err) : failureMessage);
            return false;
        } finally {
            setBusy(false);
        }
    }

    function toggleLike() {
        return runAction(
            () => api(`/api/posts/${post.id}/like`, { method: post.likedByMe ? "DELETE" : "PUT", auth: true }),
            "Could not update the like. Please try again."
        );
    }

    async function submitComment(event) {
        event.preventDefault();
        const saved = await runAction(
            () => api(`/api/posts/${post.id}/comments`, { method: "POST", body: { body: commentBody }, auth: true }),
            (err) => (err.status === 400
                ? "A comment needs some text and can be up to 1000 characters."
                : "Could not post your comment. Please try again.")
        );
        if (saved) setCommentBody("");
    }

    function deleteComment(commentId) {
        if (!window.confirm("Delete this comment?")) return Promise.resolve(false);
        return runAction(
            () => api(`/api/comments/${commentId}`, { method: "DELETE", auth: true }),
            (err) => (err.status === 403
                ? "You can only delete your own comments, or comments on your posts."
                : "Could not delete the comment.")
        );
    }

    // The post author and the comment author can both delete a comment
    function canDelete(comment) {
        return Boolean(me) && (me.id === comment.authorId || me.id === post.authorId);
    }

    if (notFound) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-6">
                <p className="text-gray-700">This post doesn&apos;t exist or hasn&apos;t been published.</p>
                <Link href="/" className="mt-4 inline-block underline">Back to home</Link>
            </main>
        );
    }

    if (!post) {
        return (
            <main className="mx-auto max-w-3xl px-4 py-6">
                {error ? <p className="text-red-600">{error}</p> : <PostSkeleton />}
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-3xl px-4 py-6">
            <Link href="/" className="text-sm underline">← All posts</Link>

            <h1 className="mt-4 text-3xl font-semibold break-words">{post.title}</h1>
            <p className="mt-2 text-sm text-gray-500">
                <Link href={`/authors/${post.authorId}`} className="hover:underline">{post.authorName}</Link>
                {" · "}
                {formatDate(post.publishedAt)}
            </p>

            {post.tags.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                        <li key={tag}>
                            <Link
                                href={`/?tag=${encodeURIComponent(tag)}`}
                                className="rounded bg-gray-100 px-2 py-0.5 text-xs hover:bg-gray-200"
                            >
                                #{tag}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-6 whitespace-pre-wrap break-words leading-7">{post.body}</div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t pt-4">
                {loggedIn ? (
                    <button
                        onClick={toggleLike}
                        disabled={busy}
                        className={`rounded border px-3 py-2 disabled:opacity-50 ${post.likedByMe ? "bg-black text-white" : ""}`}
                    >
                        {post.likedByMe ? "Liked" : "Like"}
                    </button>
                ) : (
                    <Link href="/login" className="underline">Log in to like this post</Link>
                )}
                <span className="text-sm text-gray-600">
                    {post.likeCount} {post.likeCount === 1 ? "like" : "likes"} · {post.commentCount} {post.commentCount === 1 ? "comment" : "comments"}
                </span>
            </div>

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

            <section className="mt-10">
                <h2 className="text-lg font-semibold">Comments</h2>

                {loggedIn ? (
                    <form onSubmit={submitComment} className="mt-4 flex flex-col gap-2">
                        <textarea
                            className={inputClass}
                            rows={3}
                            maxLength={1000}
                            placeholder="Write a comment"
                            required
                            value={commentBody}
                            onChange={(event) => setCommentBody(event.target.value)}
                        />
                        <button
                            type="submit"
                            disabled={busy}
                            className="self-start rounded bg-black px-3 py-2 text-white disabled:opacity-50"
                        >
                            {busy ? "Posting..." : "Post comment"}
                        </button>
                    </form>
                ) : (
                    <p className="mt-4 text-gray-600">
                        <Link href="/login" className="underline">Log in</Link> to comment.
                    </p>
                )}

                {comments.length === 0 ? (
                    <p className="mt-6 text-gray-500">No comments yet.</p>
                ) : (
                    <ul className="mt-6 flex flex-col gap-3">
                        {comments.map((comment) => (
                            <li key={comment.id} className="rounded border p-3">
                                <p className="text-sm text-gray-500">
                                    <Link href={`/authors/${comment.authorId}`} className="hover:underline">
                                        {comment.authorName}
                                    </Link>
                                    {" · "}
                                    {formatDate(comment.createdAt)}
                                </p>
                                <p className="mt-1 whitespace-pre-wrap break-words">{comment.body}</p>
                                {canDelete(comment) && (
                                    <button
                                        onClick={() => deleteComment(comment.id)}
                                        disabled={busy}
                                        className="mt-2 text-sm text-red-600 underline disabled:opacity-50"
                                    >
                                        Delete
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}

export default function PostPage() {
    return (
        <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-6"><PostSkeleton /></main>}>
            <PostInner />
        </Suspense>
    );
}
