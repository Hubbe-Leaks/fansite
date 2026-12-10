"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon/Icon";
import "./inline-editor.css";

interface InlineEditorProps {
    /** Nome do botão (lápis) e título do painel, ex.: "Editar cor do nick". */
    label: string;
    /** Ícone do botão (padrão: lápis). */
    icon?: IconName;
    children: ReactNode;
}

/**
 * Lápis discreto que abre um painel flutuante de edição ali mesmo (cor do nick, curtida).
 * Esc ou clique fora fecham e o foco volta para o lápis.
 */
export function InlineEditor({ label, icon = "edit", children }: InlineEditorProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        titleRef.current?.focus();
        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
                toggleRef.current?.focus();
            }
        }
        function handleClick(event: MouseEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("keydown", handleKey);
        document.addEventListener("mousedown", handleClick);
        return () => {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("mousedown", handleClick);
        };
    }, [isOpen]);

    function close() {
        setIsOpen(false);
        toggleRef.current?.focus();
    }

    return (
        <div className="inline-editor" ref={rootRef}>
            <button
                ref={toggleRef}
                type="button"
                className={isOpen ? "inline-editor__toggle inline-editor__toggle--open" : "inline-editor__toggle"}
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-label={label}
                title={label}
                onClick={() => setIsOpen((value) => !value)}
            >
                <Icon name={icon} size={18} />
            </button>
            <div id={panelId} className="inline-editor__panel" role="dialog" aria-label={label} hidden={!isOpen}>
                <div className="inline-editor__header">
                    <h2 ref={titleRef} className="inline-editor__title" tabIndex={-1}>
                        {label}
                    </h2>
                    <button type="button" className="inline-editor__close" onClick={close} aria-label="Fechar">
                        <Icon name="close" size={18} />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}
