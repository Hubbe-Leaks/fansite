"use client";

import { useEffect, useId, useState } from "react";
import "./info-tip.css";

interface InfoTipProps {
    /** Texto do balão (também é a descrição acessível do botão). */
    text: string;
    /** Nome do botão para leitor de tela, ex.: "Mais sobre Tema do perfil". */
    label: string;
}

/**
 * Botão "!" bem pequeno que mostra um balão de texto ao passar o mouse, focar ou tocar.
 * WCAG 1.4.13: o balão continua aberto com o mouse em cima dele e fecha com Esc.
 */
export function InfoTip({ text, label }: InfoTipProps) {
    const tipId = useId();
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        }
        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [isOpen]);

    return (
        <span className="info-tip" onMouseEnter={() => setIsOpen(true)} onMouseLeave={() => setIsOpen(false)}>
            <button
                type="button"
                className="info-tip__button"
                aria-label={label}
                aria-describedby={tipId}
                aria-expanded={isOpen}
                onFocus={() => setIsOpen(true)}
                onBlur={() => setIsOpen(false)}
                onClick={() => setIsOpen((value) => !value)}
            >
                <span aria-hidden="true">!</span>
            </button>
            <span id={tipId} role="tooltip" className={isOpen ? "info-tip__bubble info-tip__bubble--open" : "info-tip__bubble"}>
                {text}
            </span>
        </span>
    );
}
