"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { revokeSanction } from "@/app/actions/sanctions";
import { Button } from "@/components/Button/Button";
import { Tag } from "@/components/Tag/Tag";
import { SANCTION_REASON_LABELS, SANCTION_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { isSanctionActive } from "@/lib/sanctions";
import type { Sanction } from "@/types";
import "./sanction-manager.css";

interface SanctionHistoryProps {
    items: Sanction[];
    canRevoke: boolean;
    /** Lista de punições recentes do site: mostra quem recebeu, com link para a ficha. */
    showMember?: boolean;
}

/** Situação de cada punição para o selo: valendo, desfeita ou encerrada. */
function statusOf(item: Sanction): { label: string; variant: "danger" | "neutral" | "success" } {
    if (item.revokedAt) {
        return { label: "Desfeita", variant: "neutral" };
    }
    return isSanctionActive(item) ? { label: "Valendo", variant: "danger" } : { label: "Encerrada", variant: "success" };
}

/** Lista de punições com motivo, datas e, para admin, o botão de desfazer as que ainda valem (com confirmação). */
export function SanctionHistory({ items, canRevoke, showMember = false }: SanctionHistoryProps) {
    const [confirmingId, setConfirmingId] = useState<string | null>(null);
    const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
    const [isPending, startTransition] = useTransition();

    function revoke(id: string) {
        startTransition(async () => {
            const result = await revokeSanction(id);
            setConfirmingId(null);
            setMessage(result.ok ? { kind: "success", text: "Punição desfeita. A pessoa foi avisada." } : { kind: "error", text: result.error ?? "Não foi possível desfazer." });
        });
    }

    if (items.length === 0) {
        return <p className="sanction-manager__empty">Nenhuma punição registrada.</p>;
    }

    return (
        <div className="sanction-manager__history">
            <ul className="sanction-manager__list">
                {items.map((item) => {
                    const status = statusOf(item);
                    const typeLabel =
                        item.type === "suspension" && item.expiresAt
                            ? `${SANCTION_TYPE_LABELS.suspension} até ${formatDateTime(item.expiresAt)}`
                            : SANCTION_TYPE_LABELS[item.type];
                    const canUndo = canRevoke && !item.revokedAt && (item.type === "ban" || isSanctionActive(item));
                    return (
                        <li key={item.id} className="sanction-manager__item">
                            <div className="sanction-manager__item-head">
                                <p className="sanction-manager__item-title">
                                    {showMember && (
                                        <>
                                            <Link className="sanction-manager__member-link" href={`/panel/sanctions?user=${item.userId}`}>
                                                @{item.nickname}
                                            </Link>{" "}
                                            ·{" "}
                                        </>
                                    )}
                                    {typeLabel}
                                </p>
                                <Tag variant={status.variant}>{status.label}</Tag>
                            </div>
                            <p className="sanction-manager__item-text">
                                {SANCTION_REASON_LABELS[item.reason]}
                                {item.details ? `: ${item.details}` : ""}
                            </p>
                            <p className="sanction-manager__item-meta">
                                Por @{item.issuedBy} em {formatDateTime(item.createdAt)}
                                {item.type === "warning" && item.expiresAt && !item.revokedAt ? ` · conta até ${formatDateTime(item.expiresAt)}` : ""}
                            </p>
                            {canUndo &&
                                (confirmingId === item.id ? (
                                    <div className="sanction-manager__confirm-row">
                                        <span className="sanction-manager__item-meta">Desfazer esta punição?</span>
                                        <Button variant="danger" size="small" onClick={() => revoke(item.id)} isLoading={isPending}>
                                            Sim, desfazer
                                        </Button>
                                        <Button variant="tertiary" size="small" onClick={() => setConfirmingId(null)}>
                                            Cancelar
                                        </Button>
                                    </div>
                                ) : (
                                    <Button variant="tertiary" size="small" onClick={() => setConfirmingId(item.id)}>
                                        Desfazer
                                    </Button>
                                ))}
                        </li>
                    );
                })}
            </ul>
            {message && (
                <p className={message.kind === "error" ? "sanction-manager__error" : "sanction-manager__status"} role="status">
                    {message.text}
                </p>
            )}
        </div>
    );
}
