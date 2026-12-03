import { BADGE_TIER_LABELS } from "@/lib/constants";
import type { Badge } from "@/types";
import "./badge-list.css";

interface BadgeListProps {
    badges: Badge[];
    label: string;
}

/** Insígnias numa fileira só. O nível aparece em texto, não só na cor (WCAG 1.4.1). */
export function BadgeList({ badges, label }: BadgeListProps) {
    if (badges.length === 0) {
        return <p className="badge-list__empty">Nenhuma insígnia ainda.</p>;
    }

    return (
        <ul className="badge-list" aria-label={label}>
            {badges.map((badge) => (
                <li key={badge.id} className={`badge-list__item badge-list__item--${badge.tier}`} title={badge.description}>
                    <span className="badge-list__name">{badge.name}</span>
                    <span className="badge-list__tier">{BADGE_TIER_LABELS[badge.tier]}</span>
                </li>
            ))}
        </ul>
    );
}
