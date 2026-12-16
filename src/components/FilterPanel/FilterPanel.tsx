"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./filter-panel.css";

interface FilterPanelProps {
    title: string;
    children: ReactNode;
}

/**
 * Card de filtros com cabeçalho que recolhe e expande o conteúdo (padrão "disclosure": botão com aria-expanded).
 * Começa aberto; recolher ajuda principalmente no celular, para chegar mais rápido aos posts.
 */
export function FilterPanel({ title, children }: FilterPanelProps) {
    const regionId = useId();
    const [isOpen, setIsOpen] = useState(true);

    return (
        <>
            <button type="button" className="filter-panel__toggle" aria-expanded={isOpen} aria-controls={regionId} onClick={() => setIsOpen((value) => !value)}>
                <span className="filter-panel__title">
                    <Icon name="filter" size={20} className="filter-panel__icon" />
                    {title}
                </span>
                <Icon name="chevron-down" size={20} className={isOpen ? "filter-panel__chevron filter-panel__chevron--open" : "filter-panel__chevron"} />
            </button>
            <div id={regionId} className="filter-panel__content" hidden={!isOpen}>
                {children}
            </div>
        </>
    );
}
