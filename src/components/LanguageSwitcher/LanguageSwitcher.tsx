"use client";

import { useEffect, useId, useRef, useState } from "react";
import { buildButtonClassName } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { loadGoogleTranslate, saveLanguage } from "@/lib/googleTranslate";
import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageCode } from "@/lib/language";
import "./language-switcher.css";

interface LanguageSwitcherProps {
    initialLanguage: LanguageCode;
}

/**
 * Seletor de idioma do cabeçalho (PT-BR, PT-PT, EN) com o tradutor gratuito do Google.
 * O script do Google só é baixado quando o idioma não é PT-BR, para não pesar no carregamento.
 * Padrão "disclosure": fecha com Esc ou clique fora, e o foco volta para o botão.
 */
export function LanguageSwitcher({ initialLanguage }: LanguageSwitcherProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [pending, setPending] = useState<LanguageCode | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLUListElement>(null);
    const current = LANGUAGES.find((language) => language.code === initialLanguage) ?? LANGUAGES[0];

    useEffect(() => {
        if (initialLanguage !== DEFAULT_LANGUAGE) {
            loadGoogleTranslate();
        }
    }, [initialLanguage]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
        panelRef.current?.querySelector<HTMLElement>("[aria-current='true'], button")?.focus();

        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
                buttonRef.current?.focus();
            }
        }
        function handleClickOutside(event: MouseEvent) {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("keydown", handleKey);
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    function choose(language: LanguageCode) {
        if (language === initialLanguage) {
            setIsOpen(false);
            buttonRef.current?.focus();
            return;
        }
        setPending(language);
        saveLanguage(language);
        window.location.reload();
    }

    return (
        <div className="language-switcher" ref={rootRef} translate="no">
            <button
                ref={buttonRef}
                type="button"
                className={buildButtonClassName({ variant: "secondary", size: "small", className: `language-switcher__toggle${isOpen ? " button--selected" : ""}` })}
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-busy={pending ? true : undefined}
                onClick={() => setIsOpen((value) => !value)}
            >
                <Icon name="globe" size={18} />
                <span className="visually-hidden">Idioma: {current.label}</span>
                <span className="language-switcher__code" aria-hidden="true">
                    {current.short}
                </span>
                <Icon name="chevron-down" size={14} className={`language-switcher__chevron${isOpen ? " language-switcher__chevron--open" : ""}`} />
            </button>

            <ul ref={panelRef} id={panelId} className="language-switcher__panel" hidden={!isOpen}>
                {LANGUAGES.map((language) => {
                    const isCurrent = language.code === current.code;
                    return (
                        <li key={language.code} className="language-switcher__entry">
                            <button
                                type="button"
                                lang={language.code}
                                className={`language-switcher__option${isCurrent ? " language-switcher__option--current" : ""}`}
                                aria-current={isCurrent ? "true" : undefined}
                                disabled={pending !== null}
                                onClick={() => choose(language.code)}
                            >
                                {language.label}
                                {isCurrent && <Icon name="check" size={18} className="language-switcher__check" />}
                                {pending === language.code && <span className="language-switcher__spinner" aria-hidden="true" />}
                            </button>
                        </li>
                    );
                })}
            </ul>
            <p className="visually-hidden" role="status">
                {pending ? "Trocando o idioma…" : ""}
            </p>
        </div>
    );
}
