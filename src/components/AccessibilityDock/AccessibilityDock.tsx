"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "@/components/Icon/Icon";
import { SelectionReader } from "@/components/SelectionReader/SelectionReader";
import { Switch } from "@/components/Switch/Switch";
import {
    clampDockTop,
    CONTRAST_COOKIE,
    DOCK_COOKIE,
    GRAYSCALE_COOKIE,
    READER_COOKIE,
    type AccessibilityPrefs,
    type DockSide,
} from "@/lib/accessibility";
import { openVLibras, wasVLibrasOpen } from "@/lib/vlibras";
import "./accessibility-dock.css";

const ONE_YEAR = 60 * 60 * 24 * 365;
const DRAG_THRESHOLD = 6;

type LibrasStatus = "idle" | "loading" | "error";

interface DragState {
    pointerId: number;
    startX: number;
    startY: number;
    isDragging: boolean;
}

/** Grava (ou apaga) um cookie de preferência de acessibilidade por um ano. */
function saveCookie(name: string, value: string | null) {
    document.cookie = value === null ? `${name}=; path=/; max-age=0` : `${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

/**
 * Botão flutuante de acessibilidade: abre o VLibras (baixado só no clique), liga o alto contraste, a escala de cinza
 * e o leitor do texto selecionado (ligado por padrão).
 * Fica à direita por padrão; dá para segurar e arrastar até qualquer lateral, ou usar "Mover para..." no painel
 * (alternativa sem arrastar, exigida pelo WCAG 2.5.7). Tudo fica salvo em cookie para não piscar no próximo carregamento.
 */
export function AccessibilityDock({ initialPrefs }: { initialPrefs: AccessibilityPrefs }) {
    const [isOpen, setIsOpen] = useState(false);
    const [highContrast, setHighContrast] = useState(initialPrefs.highContrast);
    const [grayscale, setGrayscale] = useState(initialPrefs.grayscale);
    const [selectionReader, setSelectionReader] = useState(initialPrefs.selectionReader);
    const [side, setSide] = useState<DockSide>(initialPrefs.dockSide);
    const [top, setTop] = useState(initialPrefs.dockTop);
    const [isDragging, setIsDragging] = useState(false);
    const [librasStatus, setLibrasStatus] = useState<LibrasStatus>("idle");
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const dragRef = useRef<DragState | null>(null);
    const suppressClickRef = useRef(false);
    const panelId = useId();
    const titleId = useId();

    useEffect(() => {
        if (!wasVLibrasOpen()) {
            return;
        }
        const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1500));
        idle(() => {
            openVLibras().catch(() => setLibrasStatus("error"));
        });
    }, []);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
                toggleRef.current?.focus();
            }
        }
        function handleOutside(event: PointerEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("keydown", handleKey);
        document.addEventListener("pointerdown", handleOutside);
        return () => {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("pointerdown", handleOutside);
        };
    }, [isOpen]);

    function moveDock(nextSide: DockSide, nextTop: number) {
        const clamped = clampDockTop(nextTop);
        setSide(nextSide);
        setTop(clamped);
        saveCookie(DOCK_COOKIE, `${nextSide}:${clamped.toFixed(3)}`);
    }

    function toggleContrast(checked: boolean) {
        if (checked) {
            document.documentElement.dataset.contrast = "high";
        } else {
            delete document.documentElement.dataset.contrast;
        }
        saveCookie(CONTRAST_COOKIE, checked ? "on" : null);
        setHighContrast(checked);
    }

    function toggleGrayscale(checked: boolean) {
        if (checked) {
            document.documentElement.dataset.grayscale = "on";
        } else {
            delete document.documentElement.dataset.grayscale;
        }
        saveCookie(GRAYSCALE_COOKIE, checked ? "on" : null);
        setGrayscale(checked);
    }

    function toggleSelectionReader(checked: boolean) {
        saveCookie(READER_COOKIE, checked ? null : "off");
        setSelectionReader(checked);
    }

    async function openLibras() {
        setLibrasStatus("loading");
        try {
            await openVLibras();
            setLibrasStatus("idle");
            setIsOpen(false);
        } catch {
            setLibrasStatus("error");
        }
    }

    function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
        if (event.button !== 0) {
            return;
        }
        suppressClickRef.current = false;
        dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, isDragging: false };
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
        const drag = dragRef.current;
        const root = rootRef.current;
        if (!drag || drag.pointerId !== event.pointerId || !root) {
            return;
        }
        const deltaX = event.clientX - drag.startX;
        const deltaY = event.clientY - drag.startY;
        if (!drag.isDragging && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) {
            return;
        }
        if (!drag.isDragging) {
            drag.isDragging = true;
            setIsDragging(true);
            setIsOpen(false);
        }
        root.style.transform = `translate(${deltaX}px, calc(-50% + ${deltaY}px))`;
    }

    function finishDrag(event: ReactPointerEvent<HTMLButtonElement>, isCancelled: boolean) {
        const drag = dragRef.current;
        const root = rootRef.current;
        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }
        dragRef.current = null;
        if (!drag.isDragging || !root) {
            return;
        }
        const rect = root.getBoundingClientRect();
        root.style.transform = "";
        setIsDragging(false);
        suppressClickRef.current = true;
        if (!isCancelled) {
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            moveDock(centerX < window.innerWidth / 2 ? "left" : "right", centerY / window.innerHeight);
        }
    }

    function handleClick() {
        if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
        }
        setIsOpen((current) => !current);
    }

    const otherSide: DockSide = side === "right" ? "left" : "right";
    const opensUp = top > 0.5;
    const panelClass = [
        "accessibility-dock__panel",
        side === "right" ? "accessibility-dock__panel--from-right" : "accessibility-dock__panel--from-left",
        opensUp ? "accessibility-dock__panel--up" : "accessibility-dock__panel--down",
    ].join(" ");
    const rootClass = [
        "accessibility-dock",
        side === "right" ? "accessibility-dock--right" : "accessibility-dock--left",
        isDragging ? "accessibility-dock--dragging" : "",
    ]
        .filter(Boolean)
        .join(" ");
    const librasNote = librasStatus === "loading" ? "Carregando…" : librasStatus === "error" ? "Não abriu. Toque para tentar de novo." : "Abre o tradutor VLibras";
    const statusText = librasStatus === "loading" ? "Carregando o VLibras…" : librasStatus === "error" ? "Não foi possível abrir o VLibras. Tente de novo." : "";

    return (
        <>
            <div ref={rootRef} className={rootClass} style={{ "--dock-top": top } as CSSProperties}>
                <button
                    ref={toggleRef}
                    type="button"
                    className={isOpen ? "accessibility-dock__toggle accessibility-dock__toggle--open" : "accessibility-dock__toggle"}
                    aria-label="Acessibilidade"
                    data-tooltip={isOpen || isDragging ? undefined : "Acessibilidade"}
                    data-tooltip-position={side === "right" ? "left" : "right"}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={handleClick}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={(event) => finishDrag(event, false)}
                    onPointerCancel={(event) => finishDrag(event, true)}
                >
                    <Icon name="accessibility" size={24} />
                </button>

                <div id={panelId} className={panelClass} role="group" aria-labelledby={titleId} hidden={!isOpen}>
                    <div className="accessibility-dock__header">
                        <p id={titleId} className="accessibility-dock__title">
                            <Icon name="accessibility" size={18} />
                            Acessibilidade
                        </p>
                        <button
                            type="button"
                            className="accessibility-dock__close"
                            aria-label="Fechar opções de acessibilidade"
                            onClick={() => {
                                setIsOpen(false);
                                toggleRef.current?.focus();
                            }}
                        >
                            <Icon name="close" size={18} />
                        </button>
                    </div>

                    <div className="accessibility-dock__body">
                        <div className="accessibility-dock__options">
                            <button type="button" className="accessibility-dock__action" onClick={openLibras} aria-busy={librasStatus === "loading" || undefined} disabled={librasStatus === "loading"}>
                                <Icon name="hand" size={20} className="accessibility-dock__action-icon" />
                                <span className="accessibility-dock__action-text">
                                    Libras
                                    <span className={librasStatus === "error" ? "accessibility-dock__action-note accessibility-dock__action-note--error" : "accessibility-dock__action-note"}>
                                        {librasNote}
                                    </span>
                                </span>
                            </button>
                            <Switch label="Alto contraste" checked={highContrast} onChange={toggleContrast} />
                            <Switch label="Escala de cinza" checked={grayscale} onChange={toggleGrayscale} />
                            <Switch label="Ler texto selecionado" checked={selectionReader} onChange={toggleSelectionReader} />
                            <button type="button" className="accessibility-dock__action" onClick={() => moveDock(otherSide, top)}>
                                <Icon name="arrows-horizontal" size={20} className="accessibility-dock__action-icon" />
                                <span className="accessibility-dock__action-text">Mover botão para a {otherSide === "left" ? "esquerda" : "direita"}</span>
                            </button>
                        </div>

                        <p className="accessibility-dock__hint">Você também pode segurar e arrastar o botão até a lateral que preferir.</p>
                        <p className="visually-hidden" role="status">
                            {statusText}
                        </p>
                    </div>
                </div>
            </div>
            {selectionReader && <SelectionReader />}
        </>
    );
}
