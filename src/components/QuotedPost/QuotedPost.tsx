import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import type { QuotedPostSummary } from "@/types";
import "./quoted-post.css";

interface QuotedPostProps {
    quote: QuotedPostSummary;
    /** Sem link quando já estamos dentro de um formulário (prévia do composer). */
    isStatic?: boolean;
}

/** Bloco "resposta que marca a original", como responder uma mensagem no WhatsApp. */
export function QuotedPost({ quote, isStatic = false }: QuotedPostProps) {
    const content = (
        <>
            <span className="quoted-post__label">
                <Icon name="reply" size={16} />
                Respondendo a {quote.authorLabel}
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
