"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Avatar } from "@/components/Avatar/Avatar";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import type { NickColor, NickPaint } from "@/types";
import "./member-search.css";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

export interface MemberSuggestion {
    id: string;
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
    avatarUrl: string | null;
}

interface MemberSearchProps<T extends MemberSuggestion> {
    label: string;
    placeholder: string;
    defaultValue?: string;
    fetchSuggestions: (query: string) => Promise<T[]>;
    onSelect: (member: T) => void;
    onSubmit: (query: string) => void;
    onClear?: () => void;
    renderMeta?: (member: T) => ReactNode;
}

/** Tira o @ do começo e espaços: é assim que o apelido é comparado no banco. */
function normalize(query: string): string {
    return query.trim().replace(/^@/, "");
}

/**
 * Busca de contas pelo apelido, no visual do campo de busca do feed (lupa e "×").
 * Ao digitar 2 letras mostra sugestões (combobox acessível: setas navegam, Enter escolhe, Esc fecha).
 * Enter sem sugestão marcada faz a busca completa.
 */
export function MemberSearch<T extends MemberSuggestion>({
    label,
    placeholder,
    defaultValue = "",
    fetchSuggestions,
    onSelect,
    onSubmit,
    onClear,
    renderMeta,
}: MemberSearchProps<T>) {
    const uid = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const requestRef = useRef(0);
    const [value, setValue] = useState(defaultValue);
    const [suggestions, setSuggestions] = useState<T[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const listId = `${uid}-list`;
    const term = normalize(value);

    useEffect(() => {
        if (term.length < MIN_CHARS) {
            requestRef.current += 1;
            return;
        }
        const request = ++requestRef.current;
        const timer = window.setTimeout(async () => {
            setIsLoading(true);
            try {
                const found = await fetchSuggestions(term);
                if (request === requestRef.current) {
                    setSuggestions(found);
                    setActiveIndex(-1);
                    setHasSearched(true);
                }
            } catch {
                if (request === requestRef.current) {
                    setSuggestions([]);
                    setHasSearched(true);
                }
            } finally {
                if (request === requestRef.current) {
                    setIsLoading(false);
                }
            }
        }, DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [term, fetchSuggestions]);

    const showList = isOpen && term.length >= MIN_CHARS && hasSearched;

    function choose(member: T) {
        setValue(member.nickname);
        setIsOpen(false);
        setActiveIndex(-1);
        onSelect(member);
    }

    function clear() {
        requestRef.current += 1;
        setValue("");
        setSuggestions([]);
        setHasSearched(false);
        setIsOpen(false);
        setIsLoading(false);
        inputRef.current?.focus();
        onClear?.();
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            if (suggestions.length === 0) {
                return;
            }
            event.preventDefault();
            setIsOpen(true);
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActiveIndex((current) => (current + step + suggestions.length) % suggestions.length);
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (showList && activeIndex >= 0 && suggestions[activeIndex]) {
                choose(suggestions[activeIndex]);
            } else {
                setIsOpen(false);
                onSubmit(term);
            }
        } else if (event.key === "Escape") {
            if (showList) {
                event.preventDefault();
                setIsOpen(false);
                setActiveIndex(-1);
            } else if (value) {
                event.preventDefault();
                clear();
            }
        }
    }

    const statusText = !showList ? "" : isLoading ? "Buscando contas…" : suggestions.length === 0 ? "Nenhuma conta encontrada." : `${suggestions.length} ${suggestions.length === 1 ? "conta encontrada" : "contas encontradas"}. Use as setas para escolher.`;

    return (
        <div className="member-search" role="search">
            <div className="member-search__field">
                <label className="member-search__label" htmlFor={`${uid}-input`}>
                    <Icon name="search" size={20} className="member-search__icon" />
                    <span className="visually-hidden">{label}</span>
                </label>
                <input
                    ref={inputRef}
                    id={`${uid}-input`}
                    className="member-search__input"
                    type="search"
                    role="combobox"
                    aria-expanded={showList}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={showList && activeIndex >= 0 ? `${uid}-option-${activeIndex}` : undefined}
                    value={value}
                    onChange={(event) => {
                        setValue(event.target.value);
                        setIsOpen(true);
                        if (normalize(event.target.value).length < MIN_CHARS) {
                            setSuggestions([]);
                            setHasSearched(false);
                            setIsLoading(false);
                        }
                    }}
                    onFocus={() => setIsOpen(true)}
                    onBlur={() => setIsOpen(false)}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    enterKeyHint="search"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={40}
                />
                {isLoading && <span className="member-search__spinner" aria-hidden="true" />}
                {value && (
                    <button type="button" className="member-search__clear" onClick={clear} aria-label="Apagar texto da busca">
                        <Icon name="close" size={16} />
                    </button>
                )}
            </div>

            <ul id={listId} className="member-search__list" role="listbox" aria-label="Contas sugeridas" hidden={!showList}>
                {suggestions.map((member, index) => (
                    <li
                        key={member.id}
                        id={`${uid}-option-${index}`}
                        className={index === activeIndex ? "member-search__option member-search__option--active" : "member-search__option"}
                        role="option"
                        aria-selected={index === activeIndex}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => choose(member)}
                    >
                        <Avatar nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} imageUrl={member.avatarUrl} />
                        <span className="member-search__name">
                            <NickName nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} />
                        </span>
                        {renderMeta?.(member)}
                    </li>
                ))}
                {showList && !isLoading && suggestions.length === 0 && (
                    <li className="member-search__empty" role="presentation">
                        Nenhuma conta com “{term}”.
                    </li>
                )}
            </ul>
            <p className="visually-hidden" role="status">
                {statusText}
            </p>
        </div>
    );
}
