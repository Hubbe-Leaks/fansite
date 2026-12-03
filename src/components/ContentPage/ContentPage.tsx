import type { ReactNode } from "react";
import "./content-page.css";

interface ContentPageProps {
    title: string;
    intro?: ReactNode;
    children: ReactNode;
}

/** Página de texto (regras, privacidade, anonimato). Use as classes content-page__* no conteúdo. */
export function ContentPage({ title, intro, children }: ContentPageProps) {
    return (
        <section className="content-page">
            <div className="content-page__container">
                <div className="content-page__header">
                    <h1 className="content-page__title">{title}</h1>
                    {intro && <p className="content-page__intro">{intro}</p>}
                </div>
                <div className="content-page__body">{children}</div>
            </div>
        </section>
    );
}

export function ContentBlock({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="content-page__block">
            <h2 className="content-page__heading">{title}</h2>
            {children}
        </div>
    );
}
