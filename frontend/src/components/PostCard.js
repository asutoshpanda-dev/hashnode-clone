import Link from "next/link";
import { formatDate } from "@/lib/format";

// One post in a list. Rows are separated by rules, not boxed as cards.
// Colours come from the page's theme variables, with day-theme fallbacks for pages without a theme.
export default function PostCard({ post }) {
    return (
        <article className="border-b py-8 [border-color:var(--rule,#bae6fd)]">
            <Link
                href={`/posts/${post.slug}`}
                className="block break-words text-3xl font-extrabold leading-tight tracking-tight [color:var(--ink,#082f49)] hover:[color:var(--hover,#0369a1)] sm:text-4xl"
            >
                {post.title}
            </Link>

            {post.excerpt && (
                <p className="mt-3 break-words text-lg leading-relaxed [color:var(--body,#334155)]">
                    {post.excerpt}
                </p>
            )}

            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-base font-semibold [color:var(--meta,#075985)]">
                <Link href={`/authors/${post.authorId}`} className="[color:var(--ink,#082f49)] hover:underline">
                    {post.authorName}
                </Link>
                <span>{formatDate(post.publishedAt)}</span>
                {post.tags.map((tag) => (
                    <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}`} className="hover:underline">
                        #{tag}
                    </Link>
                ))}
            </p>
        </article>
    );
}
