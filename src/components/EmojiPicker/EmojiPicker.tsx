"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./emoji-picker.css";

interface EmojiPickerProps {
    onSelect: (emoji: string) => void;
    label?: string;
    placement?: "up-right" | "down-left";
    isCompact?: boolean;
    isOnLight?: boolean;
}

interface EmojiGroup {
    id: number;
    label: string;
    icon: string;
}

type EmojiEntry = [char: string, name: string, group: number, tags: string];

interface EmojiData {
    groups: EmojiGroup[];
    emojis: EmojiEntry[];
}

const DATA_URL = "/emoji/pt-BR.json";
const RECENT_KEY = "leaks_recent_emojis";
const RECENT_LIMIT = 24;
const SEARCH_LIMIT = 120;
const COLUMNS = 8;
const RECENT_TAB = -1;

let dataPromise: Promise<EmojiData> | null = null;

/** Baixa a lista de emojis (nomes em português) uma única vez, só quando alguém abre o seletor. */
function loadEmojiData(): Promise<EmojiData> {
    if (!dataPromise) {
        dataPromise = fetch(DATA_URL)
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Falha ao baixar os emojis.");
                }
                return response.json() as Promise<EmojiData>;
            })
            .catch((error: unknown) => {
                dataPromise = null;
                throw error;
            });
    }
    return dataPromise;
}

/** Deixa o texto sem acento e em minúsculas, para "coracao" achar "coração". */
function normalize(text: string): string {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Emojis usados por último neste navegador (nada vai para o servidor). */
function readRecent(): string[] {
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]");
        return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, RECENT_LIMIT) : [];
    } catch {
        return [];
    }
}

/** Guarda o emoji escolhido no topo da lista de recentes. */
function saveRecent(emoji: string): string[] {
    const next = [emoji, ...readRecent().filter((item) => item !== emoji)].slice(0, RECENT_LIMIT);
    try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
        // Sem localStorage (modo privado): os recentes valem só nesta visita.
    }
    return next;
}

/**
 * Seletor de emojis completo (Unicode, nomes em português): busca, categorias e "Recentes".
 * A lista é baixada ao abrir. Setas navegam na grade, Enter escolhe, Esc fecha.
 */
export function EmojiPicker({ onSelect, label = "Inserir emoji", placement = "up-right", isCompact = false, isOnLight = false }: EmojiPickerProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [data, setData] = useState<EmojiData | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [query, setQuery] = useState("");
    const [recent, setRecent] = useState<string[]>([]);
    const [activeGroup, setActiveGroup] = useState<number>(0);
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        searchRef.current?.focus();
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

    function open() {
        const stored = readRecent();
        setRecent(stored);
        setActiveGroup(stored.length > 0 ? RECENT_TAB : 0);
        setQuery("");
        setIsOpen(true);
        if (!data) {
            setLoadError(false);
            loadEmojiData()
                .then(setData)
                .catch(() => setLoadError(true));
        }
    }

    const names = useMemo(() => new Map(data?.emojis.map(([char, name]) => [char, name]) ?? []), [data]);

    const visible = useMemo<{ char: string; name: string }[]>(() => {
        if (!data) {
            return [];
        }
        const term = normalize(query.trim());
        if (term) {
            return data.emojis
                .filter(([, name, , tags]) => normalize(`${name} ${tags}`).includes(term))
                .slice(0, SEARCH_LIMIT)
                .map(([char, name]) => ({ char, name }));
        }
        if (activeGroup === RECENT_TAB) {
            return recent.map((char) => ({ char, name: names.get(char) ?? char }));
        }
        return data.emojis.filter(([, , group]) => group === activeGroup).map(([char, name]) => ({ char, name }));
    }, [data, query, activeGroup, recent, names]);

    const sectionTitle = query.trim()
        ? `Resultados para “${query.trim()}”`
        : activeGroup === RECENT_TAB
          ? "Usados recentemente"
          : (data?.groups.find((group) => group.id === activeGroup)?.label ?? "");

    function choose(emoji: string) {
        onSelect(emoji);
        setRecent(saveRecent(emoji));
        setIsOpen(false);
    }

    function selectGroup(groupId: number) {
        setQuery("");
        setActiveGroup(groupId);
        gridRef.current?.scrollTo({ top: 0 });
    }

    function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
        const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS };
        const step = steps[event.key];
        if (!step) {
            return;
        }
        event.preventDefault();
        const options = [...(gridRef.current?.querySelectorAll<HTMLButtonElement>(".emoji-picker__option") ?? [])];
        const current = options.indexOf(document.activeElement as HTMLButtonElement);
        const next = Math.min(options.length - 1, Math.max(0, current + step));
        options[next]?.focus();
    }

    function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "ArrowDown" || event.key === "Enter") {
            const first = gridRef.current?.querySelector<HTMLButtonElement>(".emoji-picker__option");
            if (first) {
                event.preventDefault();
                if (event.key === "Enter") {
                    first.click();
                } else {
                    first.focus();
                }
            }
        }
    }

    const statusText = !data ? "" : query.trim() ? (visible.length === 0 ? "Nenhum emoji encontrado." : `${visible.length} emojis encontrados.`) : "";

    return (
        <div className="emoji-picker" ref={rootRef}>
            <button
                ref={toggleRef}
                type="button"
                className={[
                    "emoji-picker__toggle",
                    isOnLight && "emoji-picker__toggle--on-light",
                    isOpen && "emoji-picker__toggle--open",
                    isCompact && "emoji-picker__toggle--compact",
                ]
                    .filter(Boolean)
                    .join(" ")}
                aria-label={label}
                data-tooltip={isOpen ? undefined : "Inserir emoji"}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => (isOpen ? setIsOpen(false) : open())}
            >
                <Icon name="smile" size={22} />
            </button>
            <div
                id={panelId}
                className={placement === "down-left" ? "emoji-picker__panel emoji-picker__panel--down-left" : "emoji-picker__panel"}
                role="group"
                aria-label="Emojis"
                hidden={!isOpen}
            >
                <div className="emoji-picker__search">
                    <Icon name="search" size={16} className="emoji-picker__search-icon" />
                    <input
                        ref={searchRef}
                        className="emoji-picker__search-input"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={handleSearchKey}
                        placeholder="Buscar emoji…"
                        aria-label="Buscar emoji"
                        autoComplete="off"
                        spellCheck={false}
                    />
                </div>

                {data && (
                    <div className="emoji-picker__tabs" role="group" aria-label="Categorias de emoji">
                        {recent.length > 0 && (
                            <button
                                type="button"
                                className={activeGroup === RECENT_TAB && !query ? "emoji-picker__tab emoji-picker__tab--active" : "emoji-picker__tab"}
                                aria-pressed={activeGroup === RECENT_TAB && !query}
                                aria-label="Usados recentemente"
                                title="Usados recentemente"
                                onClick={() => selectGroup(RECENT_TAB)}
                            >
                                <Icon name="clock" size={16} />
                            </button>
                        )}
                        {data.groups.map((group) => (
                            <button
                                key={group.id}
                                type="button"
                                className={activeGroup === group.id && !query ? "emoji-picker__tab emoji-picker__tab--active" : "emoji-picker__tab"}
                                aria-pressed={activeGroup === group.id && !query}
                                aria-label={group.label}
                                title={group.label}
                                onClick={() => selectGroup(group.id)}
                            >
                                <span aria-hidden="true">{group.icon}</span>
                            </button>
                        ))}
                    </div>
                )}

                {data && <p className="emoji-picker__section">{sectionTitle}</p>}

                <div ref={gridRef} className="emoji-picker__grid" onKeyDown={moveFocus}>
                    {!data && !loadError && <p className="emoji-picker__message">Carregando emojis…</p>}
                    {loadError && (
                        <p className="emoji-picker__message">
                            Não foi possível carregar os emojis.{" "}
                            <button type="button" className="emoji-picker__retry" onClick={open}>
                                Tentar de novo
                            </button>
                        </p>
                    )}
                    {data && visible.length === 0 && <p className="emoji-picker__message">Nenhum emoji encontrado. Tente outra palavra.</p>}
                    {visible.map((emoji) => (
                        <button key={emoji.char} type="button" className="emoji-picker__option" aria-label={emoji.name} title={emoji.name} onClick={() => choose(emoji.char)}>
                            <span aria-hidden="true">{emoji.char}</span>
                        </button>
                    ))}
                </div>
                <p className="visually-hidden" role="status">
                    {statusText}
                </p>
            </div>
        </div>
    );
}
