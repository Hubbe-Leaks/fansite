"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./select.css";

export interface SelectOption {
    value: string;
    label: string;
}

interface SelectProps {
    /** Id do botão: o <label htmlFor> da página aponta para ele. */
    id?: string;
    options: SelectOption[];
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    /** Texto quando nada foi escolhido (valor ""). */
    placeholder?: string;
    /** Nome do campo no formulário: o valor vai num input escondido. */
    name?: string;
    isInvalid?: boolean;
    describedBy?: string;
    /** Sem borda e em negrito, para filtros discretos (ex.: ordenar comentários). */
    isGhost?: boolean;
    isFullWidth?: boolean;
    /** Classe extra no bloco, para a página ajustar largura ou posição. */
    className?: string;
}

/**
 * Select da marca no padrão "combobox só de escolha" (WAI-ARIA): botão que abre a lista de opções.
 * Teclado: Enter, Espaço ou setas abrem; setas, Home e End navegam; digitar letras pula para a opção;
 * Enter escolhe, Esc fecha sem mudar e Tab escolhe a opção marcada e segue.
 * A lista sempre abre para baixo; se não couber na tela, a página rola até ela aparecer inteira. A seta gira para indicar aberto/fechado.
 */
export function Select({
    id,
    options,
    value,
    defaultValue = "",
    onChange,
    placeholder,
    name,
    isInvalid = false,
    describedBy,
    isGhost = false,
    isFullWidth = false,
    className,
}: SelectProps) {
    const uid = useId();
    const buttonId = id ?? `${uid}-button`;
    const listId = `${uid}-list`;
    const rootRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const typeaheadRef = useRef({ text: "", timer: 0 });
    const [innerValue, setInnerValue] = useState(defaultValue);
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const current = value ?? innerValue;
    const items: SelectOption[] = placeholder ? [{ value: "", label: placeholder }, ...options] : options;
    const selectedIndex = items.findIndex((item) => item.value === current);
    const selected = selectedIndex >= 0 ? items[selectedIndex] : null;
    const isPlaceholder = !selected || selected.value === "";

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        function handlePointer(event: PointerEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("pointerdown", handlePointer);
        return () => document.removeEventListener("pointerdown", handlePointer);
    }, [isOpen]);

    useEffect(() => {
        if (isOpen && activeIndex >= 0) {
            listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
        }
    }, [isOpen, activeIndex]);

    function open(index = selectedIndex >= 0 ? selectedIndex : 0) {
        setActiveIndex(index);
        setIsOpen(true);
        requestAnimationFrame(() => {
            const list = listRef.current;
            if (!list) {
                return;
            }
            const bottomBar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bottom-bar-height")) || 0;
            const overflow = list.getBoundingClientRect().bottom + 16 - (window.innerHeight - bottomBar);
            if (overflow > 0) {
                window.scrollBy({ top: overflow, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            }
        });
    }

    function choose(index: number) {
        const item = items[index];
        setIsOpen(false);
        if (!item || item.value === current) {
            return;
        }
        setInnerValue(item.value);
        onChange?.(item.value);
    }

    function jumpByTyping(key: string) {
        const state = typeaheadRef.current;
        window.clearTimeout(state.timer);
        state.text += key.toLowerCase();
        state.timer = window.setTimeout(() => {
            state.text = "";
        }, 600);
        const start = isOpen ? activeIndex + 1 : selectedIndex + 1;
        const ordered = [...items.slice(start), ...items.slice(0, start)];
        const match = ordered.find((item) => item.label.toLowerCase().startsWith(state.text));
        if (!match) {
            return;
        }
        const index = items.indexOf(match);
        if (isOpen) {
            setActiveIndex(index);
        } else {
            open(index);
        }
    }

    function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const last = items.length - 1;
        if (!isOpen) {
            if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
                event.preventDefault();
                open();
            } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                open(event.key === "Home" ? 0 : last);
            } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                jumpByTyping(event.key);
            }
            return;
        }
        switch (event.key) {
            case "ArrowDown":
                event.preventDefault();
                setActiveIndex((index) => Math.min(index + 1, last));
                break;
            case "ArrowUp":
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, 0));
                break;
            case "Home":
            case "PageUp":
                event.preventDefault();
                setActiveIndex(0);
                break;
            case "End":
            case "PageDown":
                event.preventDefault();
                setActiveIndex(last);
                break;
            case "Enter":
            case " ":
                event.preventDefault();
                choose(activeIndex);
                break;
            case "Escape":
                event.preventDefault();
                setIsOpen(false);
                break;
            case "Tab":
                choose(activeIndex);
                break;
            default:
                if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                    jumpByTyping(event.key);
                }
        }
    }

    const rootClasses = ["select", isFullWidth && "select--full", className].filter(Boolean).join(" ");
    const triggerClasses = [
        "select__trigger",
        isGhost && "select__trigger--ghost",
        isOpen && "select__trigger--open",
        isInvalid && "select__trigger--invalid",
        isPlaceholder && "select__trigger--placeholder",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={rootClasses} ref={rootRef}>
            <button
                id={buttonId}
                type="button"
                className={triggerClasses}
                role="combobox"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={listId}
                aria-activedescendant={isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
                aria-invalid={isInvalid || undefined}
                aria-describedby={describedBy}
                onClick={() => (isOpen ? setIsOpen(false) : open())}
                onKeyDown={handleKeyDown}
                onBlur={() => setIsOpen(false)}
            >
                <span className="select__value">{selected?.label ?? placeholder ?? ""}</span>
                {!isGhost && <span className="select__divider" aria-hidden="true" />}
                <span className={isOpen ? "select__arrow select__arrow--open" : "select__arrow"} aria-hidden="true">
                    <Icon name="chevron-down" size={18} />
                </span>
            </button>
            {name && <input type="hidden" name={name} value={current} />}
            <ul
                ref={listRef}
                id={listId}
                className="select__list"
                role="listbox"
                aria-labelledby={buttonId}
                tabIndex={-1}
                hidden={!isOpen}
            >
                {items.map((item, index) => {
                    const isSelected = index === selectedIndex;
                    const showsCheck = isSelected && item.value !== "";
                    const optionClasses = [
                        "select__option",
                        index === activeIndex && "select__option--active",
                        showsCheck && "select__option--selected",
                        item.value === "" && "select__option--placeholder",
                    ]
                        .filter(Boolean)
                        .join(" ");
                    return (
                        <li
                            key={item.value || "placeholder"}
                            id={`${listId}-${index}`}
                            className={optionClasses}
                            role="option"
                            aria-selected={isSelected}
                            onPointerDown={(event) => event.preventDefault()}
                            onPointerEnter={() => setActiveIndex(index)}
                            onClick={() => choose(index)}
                        >
                            {item.label}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
