"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { badgeIconUrl } from "@/lib/badgeIcons";
import { BADGE_TIER_LABELS } from "@/lib/constants";
import type { Badge } from "@/types";
import "./badge-showcase.css";

interface BadgeShowcaseProps {
    badges: Badge[];
    label: string;
    /** "end": ícones alinhados à direita a partir do tablet (card do perfil). */
    align?: "start" | "end";
}

/**
 * Vitrine no estilo do hotel: só os ícones, soltos numa grade.
 * Clicar (ou tocar) num emblema abre um balão com nome, nível e como conquistar, apontando para ele.
 * Clicar de novo, Esc ou clique fora fecham.
 */
export function BadgeShowcase({ badges, label, align = "start" }: BadgeShowcaseProps) {
    const uid = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    // Nada aberto até a pessoa clicar num emblema.
    const [selectedId, setSelectedId] = useState<string | null>(null);
    // Lado do balão: abre para o lado com mais espaço, para não sair do card.
    const [side, setSide] = useState<"left" | "right">("left");

    useEffect(() => {
        if (!selectedId) {
            return;
        }
        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                const button = rootRef.current?.querySelector<HTMLButtonElement>(`[data-badge="${selectedId}"]`);
                setSelectedId(null);
                button?.focus();
            }
        }
        function handleClick(event: globalThis.MouseEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setSelectedId(null);
            }
        }
        document.addEventListener("keydown", handleKey);
        document.addEventListener("mousedown", handleClick);
        return () => {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("mousedown", handleClick);
        };
    }, [selectedId]);

    if (badges.length === 0) {
        return <p className="badge-showcase__empty">Nenhuma insígnia ainda.</p>;
    }

    function toggle(event: MouseEvent<HTMLButtonElement>, badgeId: string) {
        if (selectedId === badgeId) {
            setSelectedId(null);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        setSide(rect.left + rect.width / 2 > window.innerWidth / 2 ? "right" : "left");
        setSelectedId(badgeId);
    }

    const selected = badges.find((badge) => badge.id === selectedId) ?? null;

    return (
        <div className="badge-showcase" ref={rootRef}>
            <ul className={align === "end" ? "badge-showcase__grid badge-showcase__grid--end" : "badge-showcase__grid"} aria-label={label}>
                {badges.map((badge) => {
                    const icon = badgeIconUrl(badge.id);
                    const isSelected = badge.id === selectedId;
                    const balloonId = `${uid}-${badge.id}`;
                    return (
                        <li key={badge.id} className="badge-showcase__item">
                            <button
                                type="button"
                                data-badge={badge.id}
                                className={isSelected ? "badge-showcase__slot badge-showcase__slot--selected" : "badge-showcase__slot"}
                                aria-expanded={isSelected}
                                aria-controls={balloonId}
                                title={badge.name}
                                onClick={(event) => toggle(event, badge.id)}
                            >
                                {icon ? (
                                    // eslint-disable-next-line @next/next/no-img-element -- WebP 96×96 já otimizado
                                    <img className="badge-showcase__icon" src={icon} width={48} height={48} alt="" decoding="async" />
                                ) : (
                                    <span className="badge-showcase__initial" aria-hidden="true">
                                        {badge.name.charAt(0)}
                                    </span>
                                )}
                                <span className="visually-hidden">
                                    {badge.name}, {BADGE_TIER_LABELS[badge.tier]}
                                </span>
                            </button>

                            {/* Balão preso ao emblema, com setinha apontando para ele. */}
                            <div
                                id={balloonId}
                                className={`badge-showcase__balloon badge-showcase__balloon--${side}`}
                                hidden={!isSelected}
                            >
                                <p className="badge-showcase__name">{badge.name}</p>
                                <p className={`badge-showcase__tier badge-showcase__tier--${badge.tier}`}>{BADGE_TIER_LABELS[badge.tier]}</p>
                                <p className="badge-showcase__description">{badge.description}</p>
                            </div>
                        </li>
                    );
                })}
            </ul>

            {/* Anúncio para leitor de tela quando o balão abre. */}
            <p className="visually-hidden" aria-live="polite">
                {selected ? `${selected.name}, ${BADGE_TIER_LABELS[selected.tier]}: ${selected.description}` : ""}
            </p>
        </div>
    );
}
