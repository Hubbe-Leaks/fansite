"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import { useToast } from "@/components/Toast/ToastProvider";
import "./share-menu.css";

interface ShareMenuProps {
    slug: string;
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
    const toast = useToast();
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const path = `/post/${slug}`;

    useEffect(() => {
        setCanShareNatively(typeof navigator !== "undefined" && typeof navigator.share === "function");
    }, []);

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
            toast({ message: "Link copiado!" });
        } catch {
            toast({ kind: "error", message: `Não deu para copiar. O link é: ${url}`, duration: null });
        }
        setIsOpen(false);
        buttonRef.current?.focus();
    }

    async function shareNatively() {
        setIsOpen(false);
        try {
            await navigator.share({ title, url: new URL(path, window.location.origin).toString() });
        } catch {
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
        </div>
    );
}
