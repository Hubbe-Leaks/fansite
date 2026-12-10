"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./emoji-picker.css";

/** Emojis nativos do sistema (sem biblioteca nem imagens: zero peso extra na página). */
const EMOJIS: { char: string; name: string }[] = [
    { char: "😀", name: "sorrindo" },
    { char: "😂", name: "chorando de rir" },
    { char: "🤣", name: "rolando de rir" },
    { char: "😊", name: "sorriso tímido" },
    { char: "😍", name: "apaixonado" },
    { char: "😎", name: "de óculos escuros" },
    { char: "🤔", name: "pensativo" },
    { char: "😮", name: "surpreso" },
    { char: "😱", name: "chocado" },
    { char: "😅", name: "sorriso nervoso" },
    { char: "😢", name: "chorando" },
    { char: "😡", name: "bravo" },
    { char: "🙄", name: "revirando os olhos" },
    { char: "😴", name: "dormindo" },
    { char: "🤫", name: "segredo" },
    { char: "👀", name: "olhos" },
    { char: "👍", name: "joinha" },
    { char: "👎", name: "não curti" },
    { char: "👏", name: "palmas" },
    { char: "🙌", name: "comemorando" },
    { char: "🙏", name: "por favor" },
    { char: "💪", name: "força" },
    { char: "🤝", name: "aperto de mão" },
    { char: "✌️", name: "paz" },
    { char: "❤️", name: "coração" },
    { char: "💙", name: "coração azul" },
    { char: "🧡", name: "coração laranja" },
    { char: "🔥", name: "fogo" },
    { char: "✨", name: "brilhos" },
    { char: "⭐", name: "estrela" },
    { char: "💎", name: "diamante" },
    { char: "👑", name: "coroa" },
    { char: "🎉", name: "festa" },
    { char: "🏨", name: "hotel" },
    { char: "🛋️", name: "sofá" },
    { char: "🎮", name: "videogame" },
    { char: "💰", name: "dinheiro" },
    { char: "🐛", name: "bug" },
    { char: "🕵️", name: "detetive" },
    { char: "💯", name: "cem" },
];

// Precisa bater com o grid-template-columns do CSS (6 × 48px cabe em telas de 320px).
const COLUMNS = 6;

interface EmojiPickerProps {
    onSelect: (emoji: string) => void;
    /** Nome acessível do botão, ex.: "Inserir emoji no comentário". */
    label?: string;
    /** Para onde o painel abre: "up-right" (padrão, campo no fim da tela) ou "down-left" (barra no topo, à esquerda). */
    placement?: "up-right" | "down-left";
    /** Botão só do tamanho do ícone no tablet/desktop (barra de ferramentas com espaçamento por gap). */
    isCompact?: boolean;
}

/** Botão de emoji com grade em popover. Setas navegam na grade, Enter escolhe, Esc fecha. */
export function EmojiPicker({ onSelect, label = "Inserir emoji", placement = "up-right", isCompact = false }: EmojiPickerProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        rootRef.current?.querySelector<HTMLElement>(".emoji-picker__option")?.focus();
        function handleKey(event: globalThis.KeyboardEvent) {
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

    function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
        const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS };
        const step = steps[event.key];
        if (!step) {
            return;
        }
        event.preventDefault();
        const options = [...(rootRef.current?.querySelectorAll<HTMLButtonElement>(".emoji-picker__option") ?? [])];
        const current = options.indexOf(document.activeElement as HTMLButtonElement);
        const next = Math.min(options.length - 1, Math.max(0, current + step));
        options[next]?.focus();
    }

    function choose(emoji: string) {
        onSelect(emoji);
        setIsOpen(false);
    }

    return (
        <div className="emoji-picker" ref={rootRef}>
            <button
                ref={toggleRef}
                type="button"
                className={["emoji-picker__toggle", isOpen && "emoji-picker__toggle--open", isCompact && "emoji-picker__toggle--compact"].filter(Boolean).join(" ")}
                aria-label={label}
                data-tooltip={isOpen ? undefined : "Inserir emoji"}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setIsOpen((value) => !value)}
            >
                <Icon name="smile" size={22} />
            </button>
            <div id={panelId} className={placement === "down-left" ? "emoji-picker__panel emoji-picker__panel--down-left" : "emoji-picker__panel"} role="group" aria-label="Emojis" hidden={!isOpen} onKeyDown={moveFocus}>
                {EMOJIS.map((emoji) => (
                    <button key={emoji.char} type="button" className="emoji-picker__option" aria-label={emoji.name} title={emoji.name} onClick={() => choose(emoji.char)}>
                        <span aria-hidden="true">{emoji.char}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
