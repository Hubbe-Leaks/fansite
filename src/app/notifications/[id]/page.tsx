import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { Tag } from "@/components/Tag/Tag";
import { CATEGORY_LABELS, REJECTION_REASON_DETAILS, REJECTION_REASON_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/services";
import { MarkAsRead } from "./MarkAsRead";
import "./notification-detail.css";

export const metadata: Metadata = {
    title: "Detalhes do aviso",
    description: "Detalhes de um aviso da sua conta no Leaks.",
    robots: { index: false, follow: false },
};

interface NotificationDetailPageProps {
    params: Promise<{ id: string }>;
}

/** Detalhe de um aviso: hoje usado para explicar a reprovação de uma publicação com perfil. */
export default async function NotificationDetailPage({ params }: NotificationDetailPageProps) {
    const { id } = await params;
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect(`/login?redirectTo=/notifications/${encodeURIComponent(id)}`);
    }
    const detail = await services.notifications.get(id);
    if (!detail) {
        notFound();
    }
    const { notification, post } = detail;
    if (notification.kind === "post_approved") {
        redirect(notification.postSlug ? `/post/${notification.postSlug}` : "/");
    }
    if (notification.kind === "queue_new") {
        redirect("/panel");
    }
    if (notification.kind !== "post_rejected") {
        redirect("/");
    }

    const reason = notification.reason;
    const details = reason ? REJECTION_REASON_DETAILS[reason] : null;

    return (
        <section className="notification-detail">
            <div className="notification-detail__container">
                {!notification.isRead && <MarkAsRead id={notification.id} />}

                <Link className="notification-detail__back" href="/">
                    <Icon name="chevron" size={16} className="notification-detail__back-icon" />
                    Voltar ao feed
                </Link>

                <header className="notification-detail__header">
                    <Tag variant="danger" icon={<Icon name="close" size={14} />}>
                        Reprovada
                    </Tag>
                    <h1 className="notification-detail__title">Sua publicação foi reprovada</h1>
                    <p className="notification-detail__date">
                        Revisada em <time dateTime={notification.createdAt}>{formatDateTime(notification.createdAt)}</time>
                    </p>
                </header>

                <div className="notification-detail__reason">
                    <div className="notification-detail__reason-header">
                        <span className="notification-detail__reason-icon" aria-hidden="true">
                            <Icon name="info" size={20} />
                        </span>
                        <div className="notification-detail__reason-text">
                            <p className="notification-detail__label">Motivo</p>
                            <h2 className="notification-detail__reason-title">{reason ? REJECTION_REASON_LABELS[reason] : "Motivo não informado"}</h2>
                        </div>
                    </div>
                    {details && <p className="notification-detail__explanation">{details.explanation}</p>}
                    {details && (
                        <div className="notification-detail__fix">
                            <h3 className="notification-detail__fix-title">Como publicar de novo</h3>
                            <ul className="notification-detail__fix-list">
                                {details.howToFix.map((tip) => (
                                    <li key={tip} className="notification-detail__fix-item">
                                        <Icon name="check" size={16} className="notification-detail__fix-icon" />
                                        {tip}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="notification-detail__preview">
                    <h2 className="notification-detail__preview-title">Como você enviou</h2>
                    {post ? (
                        <article className="notification-detail__post" aria-label="Publicação reprovada">
                            <div className="notification-detail__post-meta">
                                <Tag variant="category">{CATEGORY_LABELS[post.category]}</Tag>
                                <span className="notification-detail__post-date">
                                    Enviada em <time dateTime={post.submittedAt}>{formatDateTime(post.submittedAt)}</time>
                                </span>
                            </div>
                            {post.title && <p className="notification-detail__post-title">{post.title}</p>}
                            <p className="notification-detail__post-body">{post.body}</p>
                        </article>
                    ) : (
                        <p className="notification-detail__missing">Esta publicação já foi apagada do sistema.</p>
                    )}
                    <p className="notification-detail__note">
                        <Icon name="lock" size={16} className="notification-detail__note-icon" />
                        Só você vê esta página. As imagens enviadas são apagadas logo depois da revisão, e a publicação reprovada é excluída
                        em 30 dias.
                    </p>
                </div>

                <div className="notification-detail__actions">
                    <Button href="/#composer" variant="primary" icon={<Icon name="edit" size={18} />}>
                        Escrever nova publicação
                    </Button>
                    <Button href="/faq?topic=rules" variant="secondary">
                        Ver as regras da comunidade
                    </Button>
                </div>
            </div>
        </section>
    );
}
