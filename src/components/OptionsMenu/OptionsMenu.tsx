"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/Button/Button";
import { Icon, type IconName } from "@/components/Icon/Icon";
import "./options-menu.css";

export interface OptionsMenuItem {
    id: string;
    label: string;
    icon: IconName;
    /** Ações destrutivas ficam em vermelho e pedem confirmação. */
    isDanger?: boolean;
    /** Texto da etapa de confirmação (prevenção de erro). Sem ele, executa direto. */
    confirmText?: string;
    confirmLabel?: string;
    /** Mensagem mostrada quando a ação dá certo; o item some do menu depois disso. */
    successMessage: string;
    onSelect: () => Promise<{ ok: boolean; error?: string }>;
}

interface OptionsMenuProps {
    /** Nome acessível do botão ⋯, ex.: "Mais opções da publicação de @Leaks". */
    label: string;
    items: OptionsMenuItem[];
    className?: string;
}

type Feedback = { kind: "success" | "error"; text: string } | null;

/** Menu discreto de três pontinhos (⋯). Fecha com Esc ou clique fora; foco volta para o botão. */
export function OptionsMenu({ label, items, className }: OptionsMenuProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [confirming, setConfirming] = useState<OptionsMenuItem | null>(null);
    const [doneIds, setDoneIds] = useState<string[]>([]);
    const [feedback, setFeedback] = useState<Feedback>(null);
    const [isPending, startTransition] = useTransition();
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);

    const visibleItems = items.filter((item) => !doneIds.includes(item.id));

    function close() {
        setIsOpen(false);
        setConfirming(null);
        setFeedback(null);
    }

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        rootRef.current?.querySelector<HTMLElement>(".options-menu__item, .options-menu__confirm-text")?.focus();
        function handleKey(event: globalThis.KeyboardEvent) {
            if (event.key === "Escape") {
                close();
                toggleRef.current?.focus();
            }
        }
        function handleClick(event: MouseEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                close();
            }
        }
        document.addEventListener("keydown", handleKey);
        document.addEventListener("mousedown", handleClick);
        return () => {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("mousedown", handleClick);
        };
    }, [isOpen, confirming]);

    function run(item: OptionsMenuItem) {
        startTransition(async () => {
            const result = await item.onSelect();
            setConfirming(null);
            if (result.ok) {
                setDoneIds((current) => [...current, item.id]);
                setFeedback({ kind: "success", text: item.successMessage });
            } else {
                setFeedback({ kind: "error", text: result.error ?? "Não foi possível concluir. Tente de novo." });
            }
            toggleRef.current?.focus();
        });
    }

    function select(item: OptionsMenuItem) {
        setFeedback(null);
        if (item.confirmText) {
            setConfirming(item);
            return;
        }
        run(item);
    }

    if (items.length === 0) {
        return null;
    }

    return (
        <div className={className ? `options-menu ${className}` : "options-menu"} ref={rootRef}>
            <button
                ref={toggleRef}
                type="button"
                className="options-menu__toggle"
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-label={label}
                // Balão informativo: com um item só, diz a ação (ex.: "Denunciar publicação"); com mais, "Mais opções".
                data-tooltip={isOpen ? undefined : items.length === 1 ? items[0].label : "Mais opções"}
                onClick={() => (isOpen ? close() : setIsOpen(true))}
            >
                <Icon name="more" size={20} />
            </button>

            <div id={panelId} className="options-menu__panel" hidden={!isOpen}>
                {feedback && (
                    <p className={`options-menu__note options-menu__note--${feedback.kind}`}>{feedback.text}</p>
                )}

                {confirming ? (
                    <div className="options-menu__confirm">
                        <p className="options-menu__confirm-text" tabIndex={-1}>
                            {confirming.confirmText}
                        </p>
                        <div className="options-menu__confirm-actions">
                            <Button variant="danger" size="small" onClick={() => run(confirming)} isLoading={isPending}>
                                {confirming.confirmLabel ?? confirming.label}
                            </Button>
                            <Button variant="secondary" size="small" onClick={() => setConfirming(null)}>
                                Cancelar
                            </Button>
                        </div>
                    </div>
                ) : (
                    visibleItems.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className={item.isDanger ? "options-menu__item options-menu__item--danger" : "options-menu__item"}
                            onClick={() => select(item)}
                            disabled={isPending}
                        >
                            <Icon name={item.icon} size={16} />
                            {item.label}
                        </button>
                    ))
                )}
            </div>

            <span className="visually-hidden" role="status">
                {feedback?.text ?? ""}
            </span>
        </div>
    );
}
