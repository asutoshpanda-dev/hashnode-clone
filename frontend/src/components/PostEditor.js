"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const inputClass = "w-full rounded border bg-white px-3 py-2 text-black";

function messageFor(err) {
    if (err.status === 400) return "Check the title, body and tags. Title and body are required, and you can add up to 5 tags.";
    if (err.status === 403) return "You can only change your own posts.";
    if (err.status === 404) return "Post not found.";
    return "Something went wrong. Please try again.";
}

// Used for both new posts (no postId) and editing an existing post (with postId)
export default function PostEditor({ postId }) {
    const router = useRouter();
    const isEdit = Boolean(postId);
    const [form, setForm] = useState({ title: "", body: "", tags: "" });
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!isEdit) return;
        api(`/api/posts/mine/${postId}`, { auth: true })
            .then((data) => {
                setPost(data);
                setForm({ title: data.title, body: data.body, tags: data.tags.join(", ") });
            })
            .catch((err) => setError(messageFor(err)))
            .finally(() => setLoading(false));
    }, [isEdit, postId]);

    function updateField(event) {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    function payload() {
        return {
            title: form.title,
            body: form.body,
            tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        };
    }

    async function handleSave(event) {
        event.preventDefault();
        setError("");
        setMessage("");
        setSaving(true);
        try {
            if (isEdit) {
                const saved = await api(`/api/posts/${postId}`, { method: "PUT", body: payload(), auth: true });
                setPost(saved);
                setMessage("Saved.");
            } else {
                const created = await api("/api/posts", { method: "POST", body: payload(), auth: true });
                router.replace(`/write/${created.id}`);
            }
        } catch (err) {
            setError(messageFor(err));
        } finally {
            setSaving(false);
        }
    }

    async function handleTogglePublish() {
        setError("");
        setMessage("");
        const action = post.status === "PUBLISHED" ? "unpublish" : "publish";
        try {
            const updated = await api(`/api/posts/${postId}/${action}`, { method: "POST", auth: true });
            setPost(updated);
            setMessage(updated.status === "PUBLISHED" ? "Published." : "Moved back to drafts.");
        } catch (err) {
            setError(messageFor(err));
        }
    }

    async function handleDelete() {
        if (!window.confirm("Delete this post? This cannot be undone.")) return;
        try {
            await api(`/api/posts/${postId}`, { method: "DELETE", auth: true });
            router.push("/dashboard");
        } catch (err) {
            setError(messageFor(err));
        }
    }

    if (loading) return <main className="p-6">Loading...</main>;

    return (
        <main className="mx-auto max-w-2xl p-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">{isEdit ? "Edit post" : "New post"}</h1>
                <Link href="/dashboard" className="underline">Back to dashboard</Link>
            </div>

            <form onSubmit={handleSave} className="mt-6 flex flex-col gap-4">
                <input className={inputClass} name="title" placeholder="Title" required maxLength={200} value={form.title} onChange={updateField} />
                <textarea className={inputClass} name="body" placeholder="Write your post..." required rows={16} maxLength={10000} value={form.body} onChange={updateField} />
                <input className={inputClass} name="tags" placeholder="Tags, separated by commas (up to 5)" value={form.tags} onChange={updateField} />
                {error && <p className="text-sm text-red-600">{error}</p>}
                {message && <p className="text-sm text-green-700">{message}</p>}
                <button type="submit" disabled={saving} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
                    {saving ? "Saving..." : "Save"}
                </button>
            </form>

            {isEdit && post && (
                <section className="mt-8 flex flex-wrap items-center gap-3">
                    <span className="text-sm text-gray-600">Status: {post.status === "PUBLISHED" ? "Published" : "Draft"}</span>
                    <button onClick={handleTogglePublish} className="rounded border px-3 py-2">
                        {post.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </button>
                    <button onClick={handleDelete} className="rounded border border-red-600 px-3 py-2 text-red-600">
                        Delete
                    </button>
                </section>
            )}
        </main>
    );
}
