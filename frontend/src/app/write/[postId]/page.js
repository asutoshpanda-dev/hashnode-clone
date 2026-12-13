"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import PostEditor from "@/components/PostEditor";

// useParams needs a Suspense boundary when cache components are enabled
function EditPostInner() {
    const { postId } = useParams();
    return <PostEditor postId={postId} />;
}

export default function EditPostPage() {
    return (
        <Suspense fallback={<main className="p-6">Loading...</main>}>
            <EditPostInner />
        </Suspense>
    );
}
