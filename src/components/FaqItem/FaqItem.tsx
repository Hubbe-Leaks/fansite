import Link from "next/link";
import type { ReactNode } from "react";
import type { FaqBlock, FaqItem as FaqItemData } from "@/lib/faq";
import "./faq-item.css";

/** Converte a marcação mínima do conteúdo (**negrito** e [rótulo](/caminho)) em elementos. */
function renderInline(text: string): ReactNode[] {
    return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        if (bold) {
            return (
                <strong key={index} className="faq-item__strong">
                    {bold[1]}
                </strong>
            );
        }
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (link) {
            return (
                <Link key={index} className="faq-item__link" href={link[2]}>
                    {link[1]}
                </Link>
            );
        }
        return part;
    });
}

function renderBlock(block: FaqBlock, index: number): ReactNode {
    if (typeof block === "string") {
        return (
            <p key={index} className="faq-item__text">
                {renderInline(block)}
            </p>
        );
    }
    if ("highlight" in block) {
        return (
            <p key={index} className="faq-item__highlight">
                {renderInline(block.highlight)}
            </p>
        );
    }
    const ListTag = block.ordered ? "ol" : "ul";
    return (
        <ListTag key={index} className={`faq-item__list${block.ordered ? " faq-item__list--ordered" : ""}`}>
            {block.list.map((entry) => (
                <li key={entry}>{renderInline(entry)}</li>
            ))}
        </ListTag>
    );
}

interface FaqItemProps {
    item: FaqItemData;
    /** Abre a resposta de início (quando a lista está filtrada). */
    isOpen?: boolean;
}

/** Pergunta em acordeão nativo (details/summary): funciona sem JavaScript e com teclado. */
export function FaqItem({ item, isOpen = false }: FaqItemProps) {
    return (
        <details className="faq-item" id={item.id} open={isOpen}>
            <summary className="faq-item__question">{item.question}</summary>
            <div className="faq-item__answer">{item.answer.map(renderBlock)}</div>
        </details>
    );
}
