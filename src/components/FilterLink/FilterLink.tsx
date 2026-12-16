"use client";

import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";
import "./filter-link.css";

/** Indicador que aparece no filtro clicado enquanto a página nova carrega (só existe dentro de um Link). */
function PendingIndicator() {
    const { pending } = useLinkStatus();
    return pending ? (
        <span className="filter-link__pending" role="status">
            <span className="visually-hidden">Carregando…</span>
        </span>
    ) : null;
}

/**
 * Link dos filtros do feed e da FAQ: igual ao Link do Next, mas mostra na hora um indicador de carregamento
 * no item clicado, para a pessoa saber que o clique funcionou mesmo com a rede lenta.
 */
export function FilterLink({ children, ...props }: ComponentProps<typeof Link>) {
    return (
        <Link {...props}>
            {children}
            <PendingIndicator />
        </Link>
    );
}
