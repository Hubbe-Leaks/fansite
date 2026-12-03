"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { resolveReport } from "@/app/actions/interactions";
import { Button } from "@/components/Button/Button";
import { Tag } from "@/components/Tag/Tag";
import type { CommentReport } from "@/types";
import "./report-list.css";

export function ReportList({ initialReports }: { initialReports: CommentReport[] }) {
    const [reports, setReports] = useState(initialReports);
    const [message, setMessage] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    function handle(report: CommentReport, keepHidden: boolean) {
        startTransition(async () => {
            const result = await resolveReport(report.id, keepHidden);
            if (!result.ok) {
                setMessage(result.error ?? "Não foi possível concluir.");
                return;
            }
            setReports((current) => current.filter((item) => item.id !== report.id));
            setMessage(keepHidden ? "Comentário removido." : "Comentário restaurado.");
        });
    }

    return (
        <div className="report-list">
            <p className="report-list__status" role="status">
                {message}
            </p>
            {reports.length === 0 ? (
                <p className="report-list__empty">Nenhuma denúncia pendente.</p>
            ) : (
                <ul className="report-list__items">
                    {reports.map((report) => (
                        <li key={report.id} className="report-list__item">
                            <div className="report-list__meta">
                                <strong>@{report.commentAuthor}</strong>
                                <Tag variant="danger">{report.reportCount} denúncias</Tag>
                                {report.isHidden && <Tag variant="neutral">Escondido</Tag>}
                            </div>
                            <blockquote className="report-list__quote">{report.commentBody}</blockquote>
                            <Link className="report-list__link" href={`/post/${report.postSlug}#comments`}>
                                Ver no post
                            </Link>
                            <div className="report-list__actions">
                                <Button variant="danger" size="small" onClick={() => handle(report, true)} isLoading={isPending}>
                                    Remover comentário
                                </Button>
                                <Button variant="secondary" size="small" onClick={() => handle(report, false)}>
                                    Restaurar
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
