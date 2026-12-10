"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toggleRepost } from "@/app/actions/interactions";
import { Icon } from "@/components/Icon/Icon";
import { formatNumber } from "@/lib/format";
import "./share-menu.css";

interface RepostMenuProps {
    postId: string;
    slug: string;
    count: number;
    isReposted: boolean;
    isLoggedIn: boolean;
}

/**
 * "Repostar" no estilo Twitter/LinkedIn: repostar direto (aparece no feed como "@apelido repostou")
 * ou repostar com comentário (nova publicação que cita esta, passa pela equipe).
 * Usa o mesmo visual do menu "Compartilhar".
 */
export function RepostMenu({ postId, slug, count: initialCount, isReposted: initialReposted, isLoggedIn }: RepostMenuProps) {
    const menuId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [isReposted, setIsReposted] = useState(initialReposted);
    const [count, setCount] = useState(initialCount);
    const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
    const [isPending, startTransition] = useTransition();
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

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

    const countLabel = `${formatNumber(count)} ${count === 1 ? "repost" : "reposts"}`;

    if (!isLoggedIn) {
        return (
            <Link
                className="share-menu__toggle share-menu__toggle--repost"
                href={`/login?redirectTo=/post/${slug}`}
                aria-label={`Repostar — entre para repostar (${countLabel})`}
                data-tooltip="Repostar"
            >
                <Icon name="repost" />
                <span aria-hidden="true">{formatNumber(count)}</span>
            </Link>
        );
    }

    function toggle() {
        const next = !isReposted;
        // Otimista: muda na hora e desfaz se o servidor recusar.
        setIsReposted(next);
        setCount((value) => value + (next ? 1 : -1));
        setIsOpen(false);
        buttonRef.current?.focus();
        startTransition(async () => {
            const result = await toggleRepost(postId, next);
            if (!result.ok) {
                setIsReposted(!next);
                setCount((value) => value + (next ? -1 : 1));
                setStatus({ kind: "error", text: result.error ?? "Não foi possível repostar agora." });
                return;
            }
            setStatus({ kind: "success", text: next ? "Repostado no seu perfil e no feed." : "Repost desfeito." });
        });
    }

    return (
        <div className="share-menu" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={`share-menu__toggle share-menu__toggle--repost${isOpen ? " share-menu__toggle--open" : ""}${isReposted ? " share-menu__toggle--active" : ""}`}
                data-tooltip={isReposted ? "Repostado" : "Repostar"}
                aria-expanded={isOpen}
                aria-controls={menuId}
                aria-label={`Repostar (${countLabel}${isReposted ? ", você repostou" : ""})`}
                onClick={() => {
                    setStatus(null);
                    setIsOpen((value) => !value);
                }}
            >
                <Icon name="repost" />
                <span aria-hidden="true">{formatNumber(count)}</span>
                {/* Sinal além da cor: o check aparece quando você já repostou. */}
                {isReposted && <Icon name="check" size={14} />}
            </button>

            <div id={menuId} className="share-menu__panel" hidden={!isOpen}>
                <button type="button" className="share-menu__item" onClick={toggle} disabled={isPending}>
                    <Icon name="repost" size={18} className="share-menu__item-icon" />
                    <span className="share-menu__item-text">
                        <span className="share-menu__item-title">{isReposted ? "Desfazer repost" : "Repostar"}</span>
                        <span className="share-menu__item-description">
                            {isReposted ? "Tira do seu perfil e do feed." : "Mostra no feed e no seu perfil, sem escrever nada."}
                        </span>
                    </span>
                </button>
                <Link className="share-menu__item" href={`/?quote=${slug}#composer`} onClick={() => setIsOpen(false)}>
                    <Icon name="edit" size={18} className="share-menu__item-icon" />
                    <span className="share-menu__item-text">
                        <span className="share-menu__item-title">Repostar com comentário</span>
                        <span className="share-menu__item-description">Escreva sua opinião com esta publicação citada. Passa pela equipe.</span>
                    </span>
                </Link>
            </div>

            <span className={status?.kind === "error" ? "share-menu__status share-menu__status--error" : "share-menu__status"} role="status">
                {status?.text}
            </span>
        </div>
    );
}
