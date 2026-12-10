import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import type { QuotedPostSummary } from "@/types";
import "./quoted-post.css";

interface QuotedPostProps {
    quote: QuotedPostSummary;
    /** Sem link quando já estamos dentro de um formulário (prévia do composer). */
    isStatic?: boolean;
    /** "reply" = atualização que marca a original; "quote" = repost com comentário. */
    kind?: "reply" | "quote";
}

/**
 * Bloco que marca outra publicação: "Respondendo a" (atualização, como responder no WhatsApp)
 * ou "Repostado de" (repost com comentário, como citar no Twitter).
 */
export function QuotedPost({ quote, isStatic = false, kind = "reply" }: QuotedPostProps) {
    const content = (
        <>
            <span className="quoted-post__label">
                <Icon name={kind === "quote" ? "repost" : "reply"} size={14} />
                {kind === "quote" ? "Repostado de" : "Respondendo a"} {quote.authorLabel}
            </span>
            <span className="quoted-post__excerpt">{quote.excerpt}</span>
        </>
    );

    if (isStatic) {
        return <div className="quoted-post">{content}</div>;
    }

    return (
        <Link className="quoted-post quoted-post--link" href={`/post/${quote.slug}`} aria-label={`Ver publicação original de ${quote.authorLabel}: ${quote.excerpt}`}>
            {content}
        </Link>
    );
}
