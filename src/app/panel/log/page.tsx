import type { Metadata } from "next";
import { formatDateTime } from "@/lib/format";
import { services } from "@/lib/services";
import { requireStaff } from "../requireStaff";
import type { ModerationLogEntry } from "@/types";
import "./log.css";

export const metadata: Metadata = { title: "Registro de ações" };

const ACTION_LABELS: Record<ModerationLogEntry["action"], string> = {
    approved: "Aprovou",
    approved_with_edits: "Aprovou com ajustes",
    rejected: "Reprovou",
    reopened: "Devolveu à fila",
    restored: "Restaurou comentário",
    deleted: "Removeu comentário",
    noticed: "Deu um aviso a",
    warned: "Advertiu",
    suspended: "Suspendeu",
    banned: "Baniu",
    sanction_revoked: "Desfez a punição de",
    scheduled: "Agendou",
    access_granted: "Deu acesso de admin a",
    access_revoked: "Retirou o acesso de",
    post_deleted: "Apagou publicação",
    post_reports_dismissed: "Manteve publicação denunciada",
};

export default async function PanelLogPage() {
    await requireStaff();
    const entries = await services.moderation.listLog();

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Registro de ações</h1>
                <p className="panel__description">Quem aprovou, apagou, puniu, baniu ou mudou o acesso da equipe, e quando. Publicações anônimas aparecem sem autor.</p>
            </div>
            <div className="audit-log">
                <table className="audit-log__table">
                    <caption className="visually-hidden">Ações recentes da equipe</caption>
                    <thead>
                        <tr>
                            <th scope="col" className="audit-log__th">
                                Quando
                            </th>
                            <th scope="col" className="audit-log__th">
                                Quem
                            </th>
                            <th scope="col" className="audit-log__th">
                                Ação
                            </th>
                            <th scope="col" className="audit-log__th">
                                Alvo
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((entry) => (
                            <tr key={entry.id}>
                                <td className="audit-log__td">
                                    <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                                </td>
                                <td className="audit-log__td">@{entry.actorNickname}</td>
                                <td className="audit-log__td">{ACTION_LABELS[entry.action]}</td>
                                <td className="audit-log__td">{entry.targetLabel}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}
