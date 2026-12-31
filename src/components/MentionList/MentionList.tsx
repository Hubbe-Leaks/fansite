"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { suggestMentions } from "@/app/actions/interactions";
import { Avatar } from "@/components/Avatar/Avatar";
import { NickName } from "@/components/NickName/NickName";
import { findTypingMention } from "@/lib/mentions";
import type { PublicAuthor } from "@/types";
import "./mention-list.css";

const DEBOUNCE_MS = 150;

export interface MentionAutocomplete {
    listId: string;
    optionId: (index: number) => string;
    suggestions: PublicAuthor[];
    activeIndex: number;
    isOpen: boolean;
    /** Atributos para o campo de texto (lista ligada ao campo e opção marcada). */
    fieldProps: { "aria-autocomplete": "list"; "aria-controls": string; "aria-activedescendant": string | undefined };
    /** Relê o texto e o cursor do campo para saber se há um @apelido sendo digitado. */
    refresh: () => void;
    /** Trata setas, Enter, Tab e Esc quando a lista está aberta; devolve true se a tecla foi usada. */
    handleKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => boolean;
    choose: (member: PublicAuthor) => void;
    setActiveIndex: (index: number) => void;
    close: () => void;
}

/**
 * Autocomplete da marcação: ao digitar "@" seguido de letras no campo, busca as contas cujo apelido começa assim.
 * Setas escolhem, Enter ou Tab completam "@apelido " no lugar do que foi digitado e Esc fecha a lista.
 * `onInsert` recebe o texto novo e a posição do cursor.
 */
export function useMentionAutocomplete(
    fieldRef: RefObject<HTMLTextAreaElement | null>,
    onInsert: (value: string, caret: number) => void,
): MentionAutocomplete {
    const uid = useId();
    const listId = `${uid}-mentions`;
    const requestRef = useRef(0);
    const startRef = useRef<number | null>(null);
    const [typing, setTyping] = useState<{ start: number; query: string; caret: number } | null>(null);
    const [suggestions, setSuggestions] = useState<PublicAuthor[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isDismissed, setIsDismissed] = useState(false);
    const query = typing?.query ?? "";

    const refresh = useCallback(() => {
        const field = fieldRef.current;
        if (!field || field.selectionStart !== field.selectionEnd) {
            startRef.current = null;
            setTyping(null);
            return;
        }
        const caret = field.selectionStart ?? field.value.length;
        const found = findTypingMention(field.value, caret);
        if (!found) {
            startRef.current = null;
            setTyping(null);
            return;
        }
        if (startRef.current !== found.start) {
            startRef.current = found.start;
            setIsDismissed(false);
        }
        setTyping({ ...found, caret });
    }, [fieldRef]);

    useEffect(() => {
        if (!query) {
            requestRef.current += 1;
            setSuggestions([]);
            return;
        }
        const request = ++requestRef.current;
        const timer = window.setTimeout(async () => {
            try {
                const found = await suggestMentions(query);
                if (request === requestRef.current) {
                    setSuggestions(found);
                    setActiveIndex(0);
                }
            } catch {
                if (request === requestRef.current) {
                    setSuggestions([]);
                }
            }
        }, DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [query]);

    const isOpen = typing !== null && query.length > 0 && suggestions.length > 0 && !isDismissed;

    function close() {
        setIsDismissed(true);
    }

    function choose(member: PublicAuthor) {
        const field = fieldRef.current;
        if (!field || !typing) {
            return;
        }
        const insert = `@${member.nickname} `;
        const value = `${field.value.slice(0, typing.start)}${insert}${field.value.slice(typing.caret)}`;
        const caret = typing.start + insert.length;
        startRef.current = null;
        setTyping(null);
        setSuggestions([]);
        onInsert(value, caret);
        requestAnimationFrame(() => {
            field.focus();
            field.setSelectionRange(caret, caret);
        });
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
        if (!isOpen) {
            return false;
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActiveIndex((current) => (current + step + suggestions.length) % suggestions.length);
            return true;
        }
        if ((event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.shiftKey) || event.key === "Tab") {
            event.preventDefault();
            choose(suggestions[activeIndex] ?? suggestions[0]);
            return true;
        }
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            close();
            return true;
        }
        return false;
    }

    const optionId = (index: number) => `${listId}-option-${index}`;

    return {
        listId,
        optionId,
        suggestions,
        activeIndex,
        isOpen,
        fieldProps: { "aria-autocomplete": "list", "aria-controls": listId, "aria-activedescendant": isOpen ? optionId(activeIndex) : undefined },
        refresh,
        handleKeyDown,
        choose,
        setActiveIndex,
        close,
    };
}

/** Lista de contas sugeridas para marcar com @, aberta logo abaixo do campo de texto. */
export function MentionList({ mention }: { mention: MentionAutocomplete }) {
    const { isOpen, suggestions, activeIndex } = mention;
    const status = isOpen ? `${suggestions.length} ${suggestions.length === 1 ? "conta para marcar" : "contas para marcar"}. Use as setas e Enter para escolher.` : "";
    return (
        <>
            <ul id={mention.listId} className="mention-list" role="listbox" aria-label="Contas para marcar" hidden={!isOpen}>
                {suggestions.map((member, index) => (
                    <li
                        key={member.id}
                        id={mention.optionId(index)}
                        className={index === activeIndex ? "mention-list__option mention-list__option--active" : "mention-list__option"}
                        role="option"
                        aria-selected={index === activeIndex}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => mention.setActiveIndex(index)}
                        onClick={() => mention.choose(member)}
                    >
                        <Avatar nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} imageUrl={member.avatarUrl} />
                        <span className="mention-list__name">
                            <NickName nickname={member.nickname} color={member.nickColor} paint={member.nickPaint} role={member.role} />
                        </span>
                    </li>
                ))}
            </ul>
            <p className="visually-hidden" role="status">
                {status}
            </p>
        </>
    );
}
