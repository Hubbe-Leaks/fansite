"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { markNotificationsRead } from "@/app/actions/notifications";
import { Icon } from "@/components/Icon/Icon";
import { Tag } from "@/components/Tag/Tag";
import { REJECTION_REASON_LABELS } from "@/lib/constants";
import { formatRelative } from "@/lib/format";
import type { AppNotification } from "@/types";
import "./notification-list.css";

/**
 * Lista de avisos. Os novos ficam marcados com "Novo" nesta visita e passam a lidos ao abrir a página
 * (como em redes sociais), sem a pessoa precisar clicar em nada.
 */
export function NotificationList({ items }: { items: AppNotification[] }) {
    // Guarda quais eram novos ao abrir: marcar como lido atualiza a página, mas o destaque fica até sair dela.
    const [newIds] = useState(() => new Set(items.filter((item) => !item.isRead).map((item) => item.id)));
    const hasUnread = items.some((item) => !item.isRead);
    const marked = useRef(false);

    useEffect(() => {
        if (hasUnread && !marked.current) {
            marked.current = true;
            void markNotificationsRead();
        }
    }, [hasUnread]);

    if (items.length === 0) {
        return (
            <p className="notification-list__empty">
                <Icon name="bell" size={20} className="notification-list__empty-icon" />
                Nenhum aviso por enquanto. Quando a equipe aprovar ou reprovar uma publicação sua, você fica sabendo aqui.
            </p>
        );
    }

    return (
        <ul className="notification-list">
            {items.map((item) => {
                const time = formatRelative(item.createdAt);
                return (
                    <li key={item.id} className={`notification-list__item${newIds.has(item.id) ? " notification-list__item--unread" : ""}`}>
                        <Icon
                            name={item.kind === "post_approved" ? "check" : item.kind === "post_rejected" ? "close" : "info"}
                            size={20}
                            className={`notification-list__icon notification-list__icon--${item.kind}`}
                        />
                        <div className="notification-list__content">
                            <p className="notification-list__text">
                                {item.kind === "post_approved" && (
                                    <>
                                        Sua publicação foi aprovada e já está no feed!{" "}
                                        {item.postSlug && (
                                            <Link className="notification-list__link" href={`/post/${item.postSlug}`}>
                                                Ver publicação
                                            </Link>
                                        )}
                                    </>
                                )}
                                {item.kind === "post_rejected" && (
                                    <>
                                        Sua publicação foi reprovada. Motivo: {item.reason ? REJECTION_REASON_LABELS[item.reason] : "não informado"}.{" "}
                                        <Link className="notification-list__link" href="/rules">
                                            Ver as regras
                                        </Link>
                                    </>
                                )}
                                {item.kind === "other" && <>Você tem uma novidade na sua conta.</>}
                            </p>
                            <div className="notification-list__meta">
                                <time className="notification-list__time" dateTime={item.createdAt} title={time.long}>
                                    {time.short}
                                </time>
                                {newIds.has(item.id) && <Tag variant="neutral">Novo</Tag>}
                            </div>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
