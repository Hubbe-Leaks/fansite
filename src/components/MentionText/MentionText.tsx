import Link from "next/link";
import { Fragment } from "react";
import { splitMentions } from "@/lib/mentions";
import "./mention-text.css";

/** Mostra o texto com cada @apelido virando link para o perfil da pessoa. */
export function MentionText({ text }: { text: string }) {
    return (
        <>
            {splitMentions(text).map((part, index) =>
                part.nickname ? (
                    <Link key={index} className="mention-text__link" href={`/profile/${encodeURIComponent(part.nickname)}`}>
                        {part.text}
                    </Link>
                ) : (
                    <Fragment key={index}>{part.text}</Fragment>
                ),
            )}
        </>
    );
}
