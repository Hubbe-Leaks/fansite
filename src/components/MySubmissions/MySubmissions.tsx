import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import { Tag } from "@/components/Tag/Tag";
import { REJECTION_REASON_LABELS } from "@/lib/constants";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import type { MySubmission } from "@/types";
import "./my-submissions.css";

const STATUS: Record<MySubmission["status"], { label: string; variant: "neutral" | "category" | "danger"; icon: "clock" | "search" | "close" }> = {
    new: { label: "Na fila", variant: "neutral", icon: "clock" },
    in_review: { label: "Em revisão", variant: "category", icon: "search" },
    rejected: { label: "Reprovada", variant: "danger", icon: "close" },
};

/**
 * "Em análise" no próprio perfil: o equivalente ao código de acompanhamento do anônimo para quem publica com a conta.
 * Só a dona da conta vê (a página só renderiza quando é o próprio perfil e o banco só devolve os posts dela).
 */
export function MySubmissions({ submissions }: { submissions: MySubmission[] }) {
    return (
        // tabIndex -1: o link "Em análise" do menu leva o foco até aqui.
        <div id="em-analise" className="my-submissions" tabIndex={-1}>
            <div className="my-submissions__header">
                <h2 className="my-submissions__title">
                    Em análise <span className="my-submissions__count">{formatNumber(submissions.length)}</span>
                </h2>
                <p className="my-submissions__hint">
                    <Icon name="lock" size={14} />
                    Só você vê. Quando a equipe decidir, chega um aviso no sino.
                </p>
            </div>
            {submissions.length === 0 && (
                <p className="my-submissions__empty">
                    Nada em análise agora. Quando você publicar com a conta, a publicação aparece aqui até a equipe decidir.
                </p>
            )}
            <ul className="my-submissions__list" hidden={submissions.length === 0}>
                {submissions.map((submission) => {
                    const status = STATUS[submission.status];
                    const time = formatRelative(submission.submittedAt);
                    return (
                        <li key={submission.id} className="my-submissions__item">
                            <div className="my-submissions__meta">
                                <Tag variant={status.variant} icon={<Icon name={status.icon} size={14} />}>
                                    {status.label}
                                </Tag>
                                <time className="my-submissions__time" dateTime={submission.submittedAt} title={formatDateTime(submission.submittedAt)}>
                                    Enviada <span aria-hidden="true">{time.short}</span>
                                    <span className="visually-hidden">{time.long}</span>
                                </time>
                            </div>
                            <p className="my-submissions__excerpt">{submission.excerpt}</p>
                            {submission.status === "rejected" && (
                                <p className="my-submissions__reason">
                                    <strong>Motivo:</strong> {submission.rejectionReason ? REJECTION_REASON_LABELS[submission.rejectionReason] : "não informado"}.{" "}
                                    <Link href="/faq?topic=rules">Veja as regras para publicar de novo</Link>
                                </p>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
