import { ViewTransition, type ReactNode } from "react";

/**
 * O template remonta a cada navegação (o layout não), então aqui a página antiga "sai" e a nova "entra".
 * Animação suave via View Transitions do navegador; sem suporte, a troca é instantânea como antes.
 * As animações (page-enter / page-exit) ficam em styles/base.css.
 */
export default function Template({ children }: { children: ReactNode }) {
    return (
        <ViewTransition enter="page-enter" exit="page-exit" default="none">
            {children}
        </ViewTransition>
    );
}
