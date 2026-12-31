"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { clearReadNotifications, fetchNotifications, markNotificationRead, markNotificationsRead } from "@/app/actions/notifications";
import { Icon, type IconName } from "@/components/Icon/Icon";
import { REJECTION_REASON_LABELS, SANCTION_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime, formatRelative, toExcerpt } from "@/lib/format";
import type { AppNotification } from "@/types";
import "./notification-bell.css";

/** Quem fez a ação, com o "e mais N pessoas" dos avisos agrupados (curtidas e reposts). */
function actorsLabel(item: AppNotification): { text: string; isPlural: boolean } {
    const others = Math.max((item.count ?? 1) - 1, 0);
    if (!item.actorNickname) {
        const total = item.count ?? 1;
        return total > 1 ? { text: `${total} pessoas`, isPlural: true } : { text: "Alguém", isPlural: false };
    }
    if (others === 0) {
        return { text: `@${item.actorNickname}`, isPlural: false };
    }
    return { text: `@${item.actorNickname} e mais ${others} ${others === 1 ? "pessoa" : "pessoas"}`, isPlural: true };
}

/** Texto, ícone e destino dos avisos de curtida, comentário, resposta, repost, citação e marcação. */
function describeSocial(item: AppNotification, name: string): { title: string; meta: string; icon: IconName; href: string } | null {
    const postHref = item.postSlug ? `/post/${item.postSlug}` : `/notifications/${item.id}`;
    const commentHref = item.postSlug && item.commentId ? `/post/${item.postSlug}#comment-${item.commentId}` : postHref;
    const quote = item.excerpt ? `“${toExcerpt(item.excerpt, 70)}”` : item.hasGif ? "Enviou um GIF" : "";
    const actors = actorsLabel(item);
    const verb = (one: string, many: string) => (actors.isPlural ? many : one);
    switch (item.kind) {
        case "post_like":
            return { title: `${actors.text} ${verb("curtiu", "curtiram")} sua publicação${name}`, meta: "Curtida", icon: "heart", href: postHref };
        case "comment_like":
            return { title: `${actors.text} ${verb("curtiu", "curtiram")} seu comentário`, meta: quote || "Curtida no comentário", icon: "heart", href: commentHref };
        case "post_comment":
            return { title: `${actors.text} comentou na sua publicação${name}`, meta: quote || "Comentário", icon: "comment", href: commentHref };
        case "comment_reply":
            return { title: `${actors.text} respondeu seu comentário`, meta: quote || "Resposta", icon: "reply", href: commentHref };
        case "repost":
            return { title: `${actors.text} ${verb("repostou", "repostaram")} sua publicação${name}`, meta: "Repost", icon: "repost", href: postHref };
        case "quote":
            return { title: `${actors.text} citou sua publicação`, meta: quote || "Citação", icon: "repost", href: postHref };
        case "mention":
            return {
                title: `${actors.text} marcou você ${item.mentionSource === "comment" ? "num comentário" : "numa publicação"}`,
                meta: quote || "Marcação",
                icon: "at",
                href: item.mentionSource === "comment" ? commentHref : postHref,
            };
        default:
            return null;
    }
}

/** Texto, ícone e destino de cada aviso. */
function describe(item: AppNotification): { title: string; meta: string; icon: IconName; href: string } {
    const name = item.postTitle ? `: “${item.postTitle}”` : "";
    const social = describeSocial(item, name);
    if (social) {
        return social;
    }
    if (item.kind === "post_approved") {
        return { title: `Sua publicação foi aprovada${name}`, meta: "Aprovada", icon: "check", href: item.postSlug ? `/post/${item.postSlug}` : `/notifications/${item.id}` };
    }
    if (item.kind === "post_rejected") {
        const reason = item.reason ? REJECTION_REASON_LABELS[item.reason] : "motivo não informado";
        return { title: `Sua publicação foi reprovada${name}`, meta: `Reprovada · ${reason}`, icon: "close", href: `/notifications/${item.id}` };
    }
    if (item.kind === "queue_new") {
        const count = item.count ?? 1;
        return {
            title: count === 1 ? "1 publicação nova na fila" : `${count} publicações novas na fila`,
            meta: "Painel da equipe",
            icon: "flag",
            href: "/panel",
        };
    }
    if (item.kind === "sanction" && item.sanction) {
        const label = SANCTION_TYPE_LABELS[item.sanction.type];
        const title =
            item.sanction.type === "suspension" && item.sanction.until
                ? `Sua conta está suspensa até ${formatDateTime(item.sanction.until)}`
                : `Você recebeu ${item.sanction.type === "notice" ? "um aviso" : "uma advertência"} da equipe`;
        return { title, meta: `${label} · toque para ver o motivo`, icon: "flag", href: `/notifications/${item.id}` };
    }
    if (item.kind === "sanction_revoked") {
        return { title: "A equipe desfez uma punição sua", meta: "Punição desfeita", icon: "check", href: `/notifications/${item.id}` };
    }
    return { title: "Você tem uma novidade na sua conta", meta: "Conta", icon: "info", href: `/notifications/${item.id}` };
}

/**
 * Sino do cabeçalho com painel de notificações (o único lugar dos avisos): abre por cima da página,
 * carrega os avisos só ao abrir, marca como lidas e limpa as lidas.
 */
export function NotificationBell({ unread, variant = "header" }: { unread: number; variant?: "header" | "bar" }) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [items, setItems] = useState<AppNotification[] | null>(null);
    const [count, setCount] = useState(unread);
    const [message, setMessage] = useState<string | null>(null);
    const [isLoading, startLoading] = useTransition();
    const [isActing, startActing] = useTransition();
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => setCount(unread), [unread]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }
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

    function toggle() {
        const next = !isOpen;
        setIsOpen(next);
        setMessage(null);
        if (next) {
            startLoading(async () => {
                const result = await fetchNotifications();
                setItems(result.items);
                setCount(result.unread);
            });
        }
    }

    function markAll() {
        startActing(async () => {
            await markNotificationsRead();
            setItems((current) => current?.map((item) => ({ ...item, isRead: true })) ?? current);
            setCount(0);
            setMessage("Tudo marcado como lido.");
        });
    }

    function clearRead() {
        startActing(async () => {
            const result = await clearReadNotifications();
            if (!result.ok) {
                setMessage(result.error ?? "Não foi possível limpar agora.");
                return;
            }
            setItems((current) => current?.filter((item) => !item.isRead) ?? current);
            setMessage("Avisos lidos removidos.");
        });
    }

    function open(item: AppNotification) {
        setIsOpen(false);
        if (!item.isRead) {
            setCount((value) => Math.max(0, value - 1));
            void markNotificationRead(item.id);
        }
    }

    const hasRead = (items ?? []).some((item) => item.isRead);
    const label = count > 0 ? `Notificações: ${count} ${count === 1 ? "nova" : "novas"}` : "Notificações";

    return (
        <div className={variant === "bar" ? "notification-bell notification-bell--bar" : "notification-bell"} ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={[
                    "notification-bell__toggle",
                    variant === "bar" && "notification-bell__toggle--bar",
                    isOpen && (variant === "bar" ? "notification-bell__toggle--bar-open" : "notification-bell__toggle--open"),
                ]
                    .filter(Boolean)
                    .join(" ")}
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-label={label}
                data-tooltip={isOpen || variant === "bar" ? undefined : "Notificações"}
                data-tooltip-position="bottom"
                onClick={toggle}
            >
                <Icon name="bell" size={variant === "bar" ? 22 : 20} />
                {variant === "bar" && (
                    <span className="notification-bell__label" aria-hidden="true">
                        Notificações
                    </span>
                )}
                {count > 0 && (
                    <span className="notification-bell__count" aria-hidden="true">
                        {count > 9 ? "9+" : count}
                    </span>
                )}
            </button>

            <div id={panelId} className="notification-bell__panel" hidden={!isOpen}>
                <div className="notification-bell__header">
                    <div className="notification-bell__heading">
                        <h2 className="notification-bell__title">Notificações</h2>
                        {count > 0 && (
                            <span className="notification-bell__new">
                                {count} {count === 1 ? "nova" : "novas"}
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        className="notification-bell__close"
                        onClick={() => {
                            setIsOpen(false);
                            buttonRef.current?.focus();
                        }}
                        aria-label="Fechar notificações"
                    >
                        <Icon name="close" size={18} />
                    </button>
                </div>
                <div className="notification-bell__toolbar">
                    <button type="button" className="notification-bell__text-button" onClick={markAll} disabled={count === 0 || isActing}>
                        Marcar como lidas
                    </button>
                    <button type="button" className="notification-bell__text-button" onClick={clearRead} disabled={!hasRead || isActing}>
                        Limpar lidas
                    </button>
                </div>

                <p className="notification-bell__status" role="status">
                    {isLoading && items === null ? "Carregando notificações…" : message}
                </p>

                {items !== null && items.length === 0 && (
                    <p className="notification-bell__empty">
                        <Icon name="bell" size={20} className="notification-bell__empty-icon" />
                        Nenhuma notificação por enquanto. Quando curtirem, comentarem, repostarem ou marcarem você, ou quando a equipe revisar uma publicação sua, o aviso aparece aqui.
                    </p>
                )}

                {items !== null && items.length > 0 && (
                    <ul className="notification-bell__list">
                        {items.map((item) => {
                            const info = describe(item);
                            const time = formatRelative(item.createdAt);
                            return (
                                <li key={item.id}>
                                    <Link
                                        href={info.href}
                                        className={`notification-bell__item${item.isRead ? "" : " notification-bell__item--unread"}`}
                                        onClick={() => open(item)}
                                    >
                                        <span className={`notification-bell__icon notification-bell__icon--${item.kind}`} aria-hidden="true">
                                            <Icon name={info.icon} size={18} />
                                        </span>
                                        <span className="notification-bell__content">
                                            <span className={`notification-bell__item-title${item.isRead ? "" : " notification-bell__item-title--unread"}`}>{info.title}</span>
                                            <span className="notification-bell__meta">
                                                {info.meta} · <time dateTime={item.createdAt}>{time.short}</time>
                                            </span>
                                        </span>
                                        {!item.isRead && (
                                            <>
                                                <span className="notification-bell__dot" aria-hidden="true" />
                                                <span className="visually-hidden">(não lida)</span>
                                            </>
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}

            </div>
        </div>
    );
}
