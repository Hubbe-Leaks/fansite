"use client";

import { useId, useState } from "react";
import { badgeIconUrl } from "@/lib/badgeIcons";
import { BADGE_TIER_LABELS } from "@/lib/constants";
import type { Badge } from "@/types";
import "./badge-showcase.css";

interface BadgeShowcaseProps {
    badges: Badge[];
    label: string;
}

/**
 * Vitrine no estilo do hotel: só os ícones, soltos numa grade.
 * Passar o mouse, focar ou tocar numa insígnia mostra nome, nível e como conquistar no quadro de baixo.
 */
export function BadgeShowcase({ badges, label }: BadgeShowcaseProps) {
    const detailId = useId();
    const [selectedId, setSelectedId] = useState(badges[0]?.id ?? null);

    if (badges.length === 0) {
        return <p className="badge-showcase__empty">Nenhuma insígnia ainda.</p>;
    }

    const selected = badges.find((badge) => badge.id === selectedId) ?? badges[0];
    const selectedIcon = badgeIconUrl(selected.id);

    return (
        <div className="badge-showcase">
            <ul className="badge-showcase__grid" aria-label={label}>
                {badges.map((badge) => {
                    const icon = badgeIconUrl(badge.id);
                    const isSelected = badge.id === selected.id;
                    return (
                        <li key={badge.id} className="badge-showcase__item">
                            <button
                                type="button"
                                className={isSelected ? "badge-showcase__slot badge-showcase__slot--selected" : "badge-showcase__slot"}
                                aria-pressed={isSelected}
                                aria-controls={detailId}
                                onClick={() => setSelectedId(badge.id)}
                                onMouseEnter={() => setSelectedId(badge.id)}
                                onFocus={() => setSelectedId(badge.id)}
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
                        </li>
                    );
                })}
            </ul>

            <div id={detailId} className="badge-showcase__detail" aria-live="polite">
                {selectedIcon && (
                    // eslint-disable-next-line @next/next/no-img-element -- decorativo; o nome está ao lado
                    <img className="badge-showcase__detail-icon" src={selectedIcon} width={56} height={56} alt="" decoding="async" />
                )}
                <div className="badge-showcase__detail-text">
                    <p className="badge-showcase__name">{selected.name}</p>
                    <p className={`badge-showcase__tier badge-showcase__tier--${selected.tier}`}>{BADGE_TIER_LABELS[selected.tier]}</p>
                    <p className="badge-showcase__description">{selected.description}</p>
                </div>
            </div>
        </div>
    );
}
