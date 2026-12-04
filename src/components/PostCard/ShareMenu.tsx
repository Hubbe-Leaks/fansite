"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./share-menu.css";

interface ShareMenuProps {
    slug: string;
    /** Título ou começo do texto, usado no compartilhamento nativo do celular. */
    title: string;
}

/**
 * "Compartilhar" no estilo LinkedIn: publicar uma atualização que marca este post, copiar o link
 * ou usar o compartilhamento do próprio aparelho (quando o navegador oferece).
 */
export function ShareMenu({ slug, title }: ShareMenuProps) {
    const menuId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [canShareNatively, setCanShareNatively] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const path = `/post/${slug}`;

    useEffect(() => {
        setCanShareNatively(typeof navigator !== "undefined" && typeof navigator.share === "function");
    }, []);

    // Menu acessível: foco no primeiro item ao abrir, Esc fecha e devolve o foco, clique fora fecha.
    useEffect(() => {
        if (!isOpen) {
            return;
        }
        rootRef.current?.querySelector<HTMLElement>(".share-menu__item")?.focus();
        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
                buttonRef.current?.focus();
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

    async function copyLink() {
        const url = new URL(path, window.location.origin).toString();
        try {
            await navigator.clipboard.writeText(url);
            setStatus("Link copiado!");
        } catch {
            setStatus("Não deu para copiar. O link é: " + url);
        }
        setIsOpen(false);
        buttonRef.current?.focus();
    }

    async function shareNatively() {
        setIsOpen(false);
        try {
            await navigator.share({ title, url: new URL(path, window.location.origin).toString() });
        } catch {
            // Pessoa cancelou o compartilhamento: nada a fazer.
        }
    }

    return (
        <div className="share-menu" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={`share-menu__toggle${isOpen ? " share-menu__toggle--open" : ""}`}
                aria-expanded={isOpen}
                aria-controls={menuId}
                onClick={() => {
                    setStatus(null);
                    setIsOpen((value) => !value);
                }}
            >
                <Icon name="share" />
                <span className="share-menu__label">Compartilhar</span>
            </button>

            <div id={menuId} className="share-menu__panel" hidden={!isOpen}>
                <Link className="share-menu__item" href={`/?replyTo=${slug}#composer`} onClick={() => setIsOpen(false)}>
                    <Icon name="reply" size={18} className="share-menu__item-icon" />
                    <span className="share-menu__item-text">
                        <span className="share-menu__item-title">Publicar atualização</span>
                        <span className="share-menu__item-description">Escreva uma novidade ou correção que marca esta publicação.</span>
                    </span>
                </Link>
                <button type="button" className="share-menu__item" onClick={copyLink}>
                    <Icon name="link" size={18} className="share-menu__item-icon" />
                    <span className="share-menu__item-text">
                        <span className="share-menu__item-title">Copiar link</span>
                    </span>
                </button>
                {canShareNatively && (
                    <button type="button" className="share-menu__item" onClick={shareNatively}>
                        <Icon name="share" size={18} className="share-menu__item-icon" />
                        <span className="share-menu__item-text">
                            <span className="share-menu__item-title">Compartilhar…</span>
                            <span className="share-menu__item-description">WhatsApp, Discord e outros apps do aparelho.</span>
                        </span>
                    </button>
                )}
            </div>

            <span className="share-menu__status" role="status">
                {status}
            </span>
        </div>
    );
}
