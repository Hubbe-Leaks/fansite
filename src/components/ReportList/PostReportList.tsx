"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deletePost, dismissPostReports } from "@/app/actions/interactions";
import { Button } from "@/components/Button/Button";
import { Tag } from "@/components/Tag/Tag";
import type { PostReport } from "@/types";
import "./report-list.css";

interface PostReportListProps {
    initialReports: PostReport[];
    /** Só admin apaga publicação; editores podem manter (arquivar as denúncias). */
    canDelete: boolean;
}

export function PostReportList({ initialReports, canDelete }: PostReportListProps) {
    const [reports, setReports] = useState(initialReports);
    const [confirmingId, setConfirmingId] = useState<string | null>(null);
    const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
    const [isPending, startTransition] = useTransition();

    function handle(report: PostReport, remove: boolean) {
        startTransition(async () => {
            const result = remove ? await deletePost(report.postId) : await dismissPostReports(report.postId);
            setConfirmingId(null);
            if (!result.ok) {
                setMessage({ kind: "error", text: result.error ?? "Não foi possível concluir." });
                return;
            }
            setReports((current) => current.filter((item) => item.postId !== report.postId));
            setMessage({ kind: "success", text: remove ? "Publicação apagada." : "Publicação mantida; denúncias arquivadas." });
        });
    }

    return (
        <div className="report-list">
            <p className={message?.kind === "error" ? "report-list__status report-list__status--error" : "report-list__status"} role="status">
                {message?.text}
            </p>
            {reports.length === 0 ? (
                <p className="report-list__empty">Nenhuma publicação denunciada.</p>
            ) : (
                <ul className="report-list__items">
                    {reports.map((report) => (
                        <li key={report.postId} className="report-list__item">
                            <div className="report-list__meta">
                                <strong>{report.postAuthor ? `@${report.postAuthor}` : "Anônimo"}</strong>
                                <Tag variant="danger">
                                    {report.reportCount} {report.reportCount === 1 ? "denúncia" : "denúncias"}
                                </Tag>
                            </div>
                            <blockquote className="report-list__quote">{report.postExcerpt}</blockquote>
                            <Link className="report-list__link" href={`/post/${report.postSlug}`}>
                                Ver publicação
                            </Link>
                            {confirmingId === report.postId ? (
                                <div className="report-list__actions">
                                    <p className="report-list__confirm">Apagar de vez? Comentários e imagens também somem.</p>
                                    <Button variant="danger" size="small" onClick={() => handle(report, true)} isLoading={isPending}>
                                        Apagar de vez
                                    </Button>
                                    <Button variant="secondary" size="small" onClick={() => setConfirmingId(null)}>
                                        Cancelar
                                    </Button>
                                </div>
                            ) : (
                                <div className="report-list__actions">
                                    {canDelete && (
                                        <Button variant="danger" size="small" onClick={() => setConfirmingId(report.postId)} isDisabled={isPending}>
                                            Apagar publicação
                                        </Button>
                                    )}
                                    <Button variant="secondary" size="small" onClick={() => handle(report, false)} isDisabled={isPending}>
                                        Manter publicação
                                    </Button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
