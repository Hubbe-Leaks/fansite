import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { Tag } from "@/components/Tag/Tag";
import { CATEGORY_LABELS, CONTACT_EMAIL, REJECTION_REASON_DETAILS, REJECTION_REASON_LABELS, SANCTION_REASON_LABELS, SANCTION_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/services";
import type { AppNotification } from "@/types";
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

const SANCTION_EFFECTS: Record<"notice" | "warning" | "suspension" | "ban", string> = {
    notice: "É só uma orientação: sua conta continua funcionando normalmente e o aviso não conta para punições futuras.",
    warning:
        "Sua conta continua funcionando normalmente. A advertência conta por 90 dias: com 2 advertências valendo, a próxima infração leva a uma suspensão.",
    suspension:
        "Durante a suspensão você pode ler o site, mas não pode comentar, curtir, repostar, votar em enquetes nem publicar com seu perfil.",
    ban: "A conta foi removida do site.",
};

/** Explica um aviso de punição (aplicada ou desfeita): motivo, até quando vale e o que a pessoa ainda pode fazer. */
function SanctionDetail({ notification }: { notification: AppNotification }) {
    const sanction = notification.sanction!;
    const isRevoked = notification.kind === "sanction_revoked";
    const typeLabel = SANCTION_TYPE_LABELS[sanction.type];
    const title = isRevoked
        ? `A equipe desfez uma punição sua (${typeLabel.toLowerCase()})`
        : sanction.type === "suspension" && sanction.until
          ? `Sua conta está suspensa até ${formatDateTime(sanction.until)}`
          : `Você recebeu ${sanction.type === "notice" ? "um aviso" : "uma advertência"} da equipe`;

    return (
        <section className="notification-detail">
            <div className="notification-detail__container">
                {!notification.isRead && <MarkAsRead id={notification.id} />}

                <Link className="notification-detail__back" href="/">
                    <Icon name="chevron" size={16} className="notification-detail__back-icon" />
                    Voltar ao feed
                </Link>

                <header className="notification-detail__header">
                    <Tag variant={isRevoked ? "success" : "danger"} icon={<Icon name={isRevoked ? "check" : "flag"} size={14} />}>
                        {isRevoked ? "Punição desfeita" : typeLabel}
                    </Tag>
                    <h1 className="notification-detail__title">{title}</h1>
                    <p className="notification-detail__date">
                        Em <time dateTime={notification.createdAt}>{formatDateTime(notification.createdAt)}</time>
                    </p>
                </header>

                {isRevoked ? (
                    <div className="notification-detail__reason">
                        <p className="notification-detail__explanation">
                            Depois de revisar o caso, a equipe retirou esta punição. Ela não conta mais para punições futuras.
                        </p>
                    </div>
                ) : (
                    <div className="notification-detail__reason">
                        <div className="notification-detail__reason-header">
                            <span className="notification-detail__reason-icon" aria-hidden="true">
                                <Icon name="info" size={20} />
                            </span>
                            <div className="notification-detail__reason-text">
                                <p className="notification-detail__label">Motivo</p>
                                <h2 className="notification-detail__reason-title">
                                    {sanction.reason ? SANCTION_REASON_LABELS[sanction.reason] : "Motivo não informado"}
                                </h2>
                            </div>
                        </div>
                        {sanction.details && <p className="notification-detail__explanation">“{sanction.details}”</p>}
                        <div className="notification-detail__fix">
                            <h3 className="notification-detail__fix-title">O que isso muda</h3>
                            <p className="notification-detail__explanation">{SANCTION_EFFECTS[sanction.type]}</p>
                            <p className="notification-detail__explanation">
                                Achou que foi um engano? Escreva para <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> e peça a revisão. Um admin
                                pode desfazer a punição.
                            </p>
                        </div>
                    </div>
                )}

                <div className="notification-detail__actions">
                    <Button href="/faq?topic=rules" variant="secondary">
                        Ver as regras da comunidade
                    </Button>
                </div>
            </div>
        </section>
    );
}

/** Detalhe de um aviso: reprovação de uma publicação com perfil ou punição aplicada/desfeita. */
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
    if ((notification.kind === "sanction" || notification.kind === "sanction_revoked") && notification.sanction) {
        return <SanctionDetail notification={notification} />;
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
