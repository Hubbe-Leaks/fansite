"use client";

import { useEffect, useId, useRef, useState, useTransition, type MouseEvent, type PointerEvent } from "react";
import { saveBadgeOrder } from "@/app/actions/profile";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { badgeIconUrl } from "@/lib/badgeIcons";
import { BADGE_TIER_LABELS } from "@/lib/constants";
import type { Badge } from "@/types";
import "./badge-showcase.css";

interface BadgeShowcaseProps {
    badges: Badge[];
    label: string;
    align?: "start" | "end";
    canReorder?: boolean;
}

/** Devolve uma cópia da lista com o item da posição "from" levado para a posição "to". */
function moveItem<T>(list: T[], from: number, to: number): T[] {
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
}

/**
 * Vitrine no estilo do hotel: só os ícones, soltos numa grade.
 * Clicar (ou tocar) num emblema abre um balão com nome, nível e como conquistar, apontando para ele.
 * Clicar de novo, Esc ou clique fora fecham.
 * A dona do perfil pode entrar em "Organizar": arrasta os emblemas (mouse ou dedo) ou usa as setas de cada um
 * (alternativa sem arrastar, WCAG 2.5.7) e salva a ordem.
 */
export function BadgeShowcase({ badges, label, align = "start", canReorder = false }: BadgeShowcaseProps) {
    const uid = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [side, setSide] = useState<"left" | "right">("left");
    const [isEditing, setIsEditing] = useState(false);
    const [order, setOrder] = useState<Badge[]>(badges);
    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const [announcement, setAnnouncement] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isSaving, startSaving] = useTransition();
    const [savedOrder, setSavedOrder] = useState<Badge[] | null>(null);
    const [lastBadges, setLastBadges] = useState(badges);
    if (lastBadges !== badges) {
        setLastBadges(badges);
        setSavedOrder(null);
    }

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
        setAnnouncement("");
        setSelectedId(badgeId);
    }

    const selected = (savedOrder ?? badges).find((badge) => badge.id === selectedId) ?? null;
    const items = isEditing ? order : (savedOrder ?? badges);

    function startEditing() {
        setOrder(savedOrder ?? badges);
        setSelectedId(null);
        setError(null);
        setIsEditing(true);
        setAnnouncement("Modo organizar: arraste os emblemas ou use as setas. Depois, salve a ordem.");
    }

    function cancelEditing() {
        setIsEditing(false);
        setDragIndex(null);
        setError(null);
        setAnnouncement("Organização cancelada. A ordem anterior foi mantida.");
    }

    function move(from: number, to: number) {
        if (to < 0 || to >= order.length || from === to) {
            return;
        }
        setOrder((current) => moveItem(current, from, to));
        setAnnouncement(`${order[from].name} agora está na posição ${to + 1} de ${order.length}.`);
    }

    function save() {
        setError(null);
        startSaving(async () => {
            const result = await saveBadgeOrder(order.map((badge) => badge.id));
            if (!result.ok) {
                setError(result.error ?? "Não foi possível salvar a ordem agora.");
                return;
            }
            setSavedOrder(order);
            setIsEditing(false);
            setAnnouncement("Ordem dos emblemas salva.");
        });
    }

    function handlePointerDown(event: PointerEvent<HTMLButtonElement>, index: number) {
        if (event.button !== 0) {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragIndex(index);
    }

    function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (dragIndex === null) {
            return;
        }
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-badge-index]");
        const targetIndex = target ? Number(target.dataset.badgeIndex) : dragIndex;
        if (targetIndex !== dragIndex) {
            setOrder((current) => moveItem(current, dragIndex, targetIndex));
            setDragIndex(targetIndex);
        }
    }

    function handlePointerUp() {
        if (dragIndex !== null) {
            setAnnouncement(`${order[dragIndex].name} agora está na posição ${dragIndex + 1} de ${order.length}.`);
        }
        setDragIndex(null);
    }

    return (
        <div className="badge-showcase" ref={rootRef}>
            {canReorder && badges.length > 1 && (
                <div className={align === "end" ? "badge-showcase__toolbar badge-showcase__toolbar--end" : "badge-showcase__toolbar"}>
                    {isEditing ? (
                        <>
                            <p className="badge-showcase__hint">Arraste os emblemas ou use as setas. O primeiro aparece na frente.</p>
                            <div className="badge-showcase__actions">
                                <Button variant="tertiary" size="small" onClick={cancelEditing} isDisabled={isSaving}>
                                    Cancelar
                                </Button>
                                <Button variant="primary" size="small" onClick={save} isLoading={isSaving}>
                                    Salvar ordem
                                </Button>
                            </div>
                        </>
                    ) : (
                        <Button variant="tertiary" size="small" onClick={startEditing} icon={<Icon name="arrows-horizontal" size={16} />}>
                            Organizar emblemas
                        </Button>
                    )}
                </div>
            )}
            {error && (
                <p className="badge-showcase__error" role="alert">
                    {error}
                </p>
            )}
            <ul
                className={[
                    "badge-showcase__grid",
                    align === "end" && "badge-showcase__grid--end",
                    isEditing && "badge-showcase__grid--editing",
                ]
                    .filter(Boolean)
                    .join(" ")}
                aria-label={isEditing ? `${label}: organizando` : label}
            >
                {items.map((badge, index) => {
                    const icon = badgeIconUrl(badge.id);
                    const isSelected = badge.id === selectedId;
                    const balloonId = `${uid}-${badge.id}`;
                    return (
                        isEditing ? (
                            <li
                                key={badge.id}
                                className={dragIndex === index ? "badge-showcase__item badge-showcase__item--editing badge-showcase__item--dragging" : "badge-showcase__item badge-showcase__item--editing"}
                                data-badge-index={index}
                            >
                                <button
                                    type="button"
                                    className="badge-showcase__slot badge-showcase__slot--editing"
                                    aria-label={`${badge.name}, posição ${index + 1} de ${items.length}. Arraste para mudar de lugar.`}
                                    onPointerDown={(event) => handlePointerDown(event, index)}
                                    onPointerMove={handlePointerMove}
                                    onPointerUp={handlePointerUp}
                                    onPointerCancel={handlePointerUp}
                                >
                                    {icon ? (
                                        // eslint-disable-next-line @next/next/no-img-element -- WebP já otimizado
                                        <img className="badge-showcase__icon" src={icon} width={48} height={48} alt="" decoding="async" draggable={false} />
                                    ) : (
                                        <span className="badge-showcase__initial" aria-hidden="true">
                                            {badge.name.charAt(0)}
                                        </span>
                                    )}
                                    <span className="badge-showcase__position" aria-hidden="true">
                                        {index + 1}
                                    </span>
                                </button>
                                <div className="badge-showcase__move">
                                    <button
                                        type="button"
                                        className="badge-showcase__move-button"
                                        onClick={() => move(index, index - 1)}
                                        disabled={index === 0}
                                        aria-label={`Mover ${badge.name} para antes`}
                                    >
                                        <Icon name="chevron" size={16} className="badge-showcase__move-icon badge-showcase__move-icon--back" />
                                    </button>
                                    <button
                                        type="button"
                                        className="badge-showcase__move-button"
                                        onClick={() => move(index, index + 1)}
                                        disabled={index === items.length - 1}
                                        aria-label={`Mover ${badge.name} para depois`}
                                    >
                                        <Icon name="chevron" size={16} />
                                    </button>
                                </div>
                            </li>
                        ) : (
                            <li key={badge.id} className="badge-showcase__item">
                                <button
                                    type="button"
                                    data-badge={badge.id}
                                    className={[
                                        "badge-showcase__slot",
                                        badge.tier === "rare" && "badge-showcase__slot--rare",
                                        isSelected && "badge-showcase__slot--selected",
                                    ]
                                        .filter(Boolean)
                                        .join(" ")}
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
                        )
                    );
                })}
            </ul>

            <p className="visually-hidden" aria-live="polite">
                {isEditing || announcement ? announcement : selected ? `${selected.name}, ${BADGE_TIER_LABELS[selected.tier]}: ${selected.description}` : ""}
            </p>
        </div>
    );
}
