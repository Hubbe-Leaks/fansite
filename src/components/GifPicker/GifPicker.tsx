"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { searchGifs } from "@/app/actions/gifs";
import { Icon } from "@/components/Icon/Icon";
import type { GifResult } from "@/types";
import "./gif-picker.css";

interface GifPickerProps {
    onSelect: (gif: GifResult, query: string) => void;
    label?: string;
}

const COLUMNS = 2;
const DEBOUNCE_MS = 450;

/**
 * Botão "GIF" com busca no KLIPY (pelo servidor do Leaks; a chave nunca vai ao navegador).
 * Abre com os populares; digitar busca; setas navegam na grade, Enter escolhe, Esc fecha.
 */
export function GifPicker({ onSelect, label = "Inserir GIF" }: GifPickerProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [items, setItems] = useState<GifResult[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);
    const requestRef = useRef(0);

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

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        const request = ++requestRef.current;
        const timer = window.setTimeout(
            async () => {
                setIsLoading(true);
                setError(null);
                const result = await searchGifs(query);
                if (request !== requestRef.current) {
                    return;
                }
                setIsLoading(false);
                if (result.ok) {
                    setItems(result.items ?? []);
                    gridRef.current?.scrollTo({ top: 0 });
                } else {
                    setItems([]);
                    setError(result.error ?? "Não foi possível buscar GIFs agora.");
                }
            },
            query ? DEBOUNCE_MS : 0,
        );
        return () => window.clearTimeout(timer);
    }, [isOpen, query]);

    function choose(gif: GifResult) {
        onSelect(gif, query.trim());
        setIsOpen(false);
    }

    function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
        const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS };
        const step = steps[event.key];
        if (!step) {
            return;
        }
        event.preventDefault();
        const options = [...(gridRef.current?.querySelectorAll<HTMLButtonElement>(".gif-picker__option") ?? [])];
        const current = options.indexOf(document.activeElement as HTMLButtonElement);
        options[Math.min(options.length - 1, Math.max(0, current + step))]?.focus();
    }

    function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "ArrowDown") {
            const first = gridRef.current?.querySelector<HTMLButtonElement>(".gif-picker__option");
            if (first) {
                event.preventDefault();
                first.focus();
            }
        }
    }

    const statusText = isLoading ? "Buscando GIFs…" : error ? error : items && query ? `${items.length} GIFs encontrados.` : "";

    return (
        <div className="gif-picker" ref={rootRef}>
            <button
                ref={toggleRef}
                type="button"
                className={isOpen ? "gif-picker__toggle gif-picker__toggle--open" : "gif-picker__toggle"}
                aria-label={label}
                aria-expanded={isOpen}
                aria-controls={panelId}
                data-tooltip={isOpen ? undefined : "Inserir GIF"}
                onClick={() => setIsOpen((value) => !value)}
            >
                <span className="gif-picker__badge" aria-hidden="true">
                    GIF
                </span>
            </button>

            <div id={panelId} className="gif-picker__panel" role="group" aria-label="GIFs" hidden={!isOpen}>
                <div className="gif-picker__search">
                    <Icon name="search" size={16} className="gif-picker__search-icon" />
                    <input
                        ref={searchRef}
                        className="gif-picker__search-input"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={handleSearchKey}
                        placeholder="Pesquisar no KLIPY"
                        aria-label="Pesquisar GIF no KLIPY"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={50}
                    />
                </div>
                <p className="gif-picker__section">{query.trim() ? `Resultados para “${query.trim()}”` : "Populares"}</p>

                <div ref={gridRef} className="gif-picker__grid" onKeyDown={moveFocus} aria-busy={isLoading || undefined}>
                    {items === null && !error && <p className="gif-picker__message">Carregando GIFs…</p>}
                    {error && <p className="gif-picker__message">{error}</p>}
                    {items && items.length === 0 && !error && !isLoading && <p className="gif-picker__message">Nenhum GIF encontrado. Tente outra palavra.</p>}
                    {items?.map((gif) => (
                        <button key={gif.slug} type="button" className="gif-picker__option" aria-label={gif.title ? `GIF: ${gif.title}` : "GIF sem título"} onClick={() => choose(gif)}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura servida pela CDN do KLIPY */}
                            <img className="gif-picker__image" src={gif.preview.url} width={gif.preview.width} height={gif.preview.height} alt="" loading="lazy" decoding="async" />
                        </button>
                    ))}
                </div>
                <p className="gif-picker__credit">Powered by KLIPY</p>
                <p className="visually-hidden" role="status">
                    {statusText}
                </p>
            </div>
        </div>
    );
}
