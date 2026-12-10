"use client";

import Image from "next/image";
import { useId, useState, useTransition } from "react";
import { approveQueueItem, rejectQueueItem, undoQueueItem } from "@/app/actions/interactions";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { QuotedPost } from "@/components/QuotedPost/QuotedPost";
import { Tag } from "@/components/Tag/Tag";
import { CATEGORY_LABELS, REJECTION_REASON_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { QueueItem, RejectionReason } from "@/types";
import "./moderation-queue.css";

const STATUS_LABELS: Record<QueueItem["status"], string> = {
    new: "Nova",
    in_review: "Em análise",
    approved: "Aprovada",
    rejected: "Reprovada",
    scheduled: "Agendada",
};

type Decision = { item: QueueItem; label: string };

export function ModerationQueue({ initialItems }: { initialItems: QueueItem[] }) {
    const [items, setItems] = useState(initialItems);
    const [lastDecision, setLastDecision] = useState<Decision | null>(null);
    const [undoError, setUndoError] = useState<string | null>(null);
    const [isUndoing, startUndo] = useTransition();

    function resolve(item: QueueItem, label: string) {
        setItems((current) => current.filter((entry) => entry.id !== item.id));
        setLastDecision({ item, label });
    }

    function undo() {
        if (!lastDecision) {
            return;
        }
        const decision = lastDecision;
        setUndoError(null);
        startUndo(async () => {
            // Devolve a publicação para "Em análise" (até 10 minutos depois da decisão).
            const result = await undoQueueItem(decision.item.id);
            if (!result.ok) {
                setUndoError(result.error ?? "Não foi possível desfazer.");
                return;
            }
            setItems((current) => [{ ...decision.item, status: "in_review" }, ...current]);
            setLastDecision(null);
        });
    }

    return (
        <div className="moderation-queue">
            <div className="moderation-queue__status" aria-live="polite">
                {lastDecision && (
                    <div className="moderation-queue__toast">
                        <span>{lastDecision.label}</span>
                        <Button variant="tertiary" size="small" onClick={undo} isLoading={isUndoing}>
                            Desfazer
                        </Button>
                    </div>
                )}
                {undoError && (
                    <p className="moderation-queue__error" role="alert">
                        {undoError}
                    </p>
                )}
            </div>

            <p className="moderation-queue__count">
                {items.length === 0 ? "Fila vazia. Bom trabalho!" : `${items.length} ${items.length === 1 ? "publicação" : "publicações"} na fila`}
            </p>

            <ul className="moderation-queue__list">
                {items.map((item) => (
                    <li key={item.id}>
                        <QueueCard item={item} onResolved={resolve} />
                    </li>
                ))}
            </ul>
        </div>
    );
}

function QueueCard({ item, onResolved }: { item: QueueItem; onResolved: (item: QueueItem, label: string) => void }) {
    const uid = useId();
    const [mode, setMode] = useState<"idle" | "edit" | "reject">("idle");
    const [reason, setReason] = useState<RejectionReason | "">("");
    const [editedBody, setEditedBody] = useState(item.body);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const authorLabel = item.authorNickname ? `@${item.authorNickname}` : "Anônimo";

    function approve(withEdits: boolean) {
        startTransition(async () => {
            // Com ajustes: envia o texto corrigido; o banco registra "aprovou com ajustes" só se mudou de fato.
            const result = await approveQueueItem(item.id, withEdits ? editedBody : null);
            if (!result.ok) {
                setError(result.error ?? "Não foi possível aprovar.");
                return;
            }
            onResolved(item, `Publicação de ${authorLabel} aprovada${withEdits ? " com ajustes" : ""}.`);
        });
    }

    function reject() {
        if (!reason) {
            setError("Escolha o motivo da reprovação.");
            return;
        }
        startTransition(async () => {
            const result = await rejectQueueItem(item.id, reason);
            if (!result.ok) {
                setError(result.error ?? "Não foi possível reprovar.");
                return;
            }
            onResolved(item, `Publicação de ${authorLabel} reprovada: ${REJECTION_REASON_LABELS[reason]}.`);
        });
    }

    return (
        <article className="queue-card" aria-labelledby={`${uid}-author`}>
            <header className="queue-card__header">
                <p className="queue-card__author" id={`${uid}-author`}>
                    {item.authorNickname ? (
                        `@${item.authorNickname}`
                    ) : (
                        <>
                            <Icon name="mask" size={18} /> Anônimo
                        </>
                    )}
                </p>
                <div className="queue-card__tags">
                    <Tag variant="neutral">{STATUS_LABELS[item.status]}</Tag>
                    <Tag variant={item.category === "rare" ? "rare" : "category"}>{CATEGORY_LABELS[item.category]}</Tag>
                </div>
                <time className="queue-card__time" dateTime={item.submittedAt}>
                    Enviada {formatDateTime(item.submittedAt)}
                </time>
            </header>

            {item.replyTo && <QuotedPost quote={item.replyTo} />}
            {item.quoteOf && <QuotedPost quote={item.quoteOf} kind="quote" />}
            {item.pollOptions.length > 0 && (
                <div className="queue-card__poll">
                    <p className="queue-card__poll-title">Enquete</p>
                    <ol className="queue-card__poll-options">
                        {item.pollOptions.map((option) => (
                            <li key={option}>{option}</li>
                        ))}
                    </ol>
                </div>
            )}
            {item.title && <h2 className="queue-card__title">{item.title}</h2>}

            {mode === "edit" ? (
                <div className="queue-card__editor">
                    <label className="queue-card__label" htmlFor={`${uid}-body`}>
                        Corrigir digitação (sem mudar o sentido)
                    </label>
                    <textarea
                        id={`${uid}-body`}
                        className="queue-card__textarea"
                        rows={4}
                        value={editedBody}
                        onChange={(event) => setEditedBody(event.target.value)}
                    />
                    {item.images.length > 0 && (
                        <p className="queue-card__hint">
                            Desfoque de nomes e corte de imagem: o editor de imagem entra junto com o backend (veja docs/backend.md).
                        </p>
                    )}
                </div>
            ) : (
                <p className="queue-card__body">{item.body}</p>
            )}

            {item.images.length > 0 && (
                <ul className="queue-card__gallery">
                    {item.images.map((image) => (
                        <li key={image.id} className="queue-card__media">
                            {/* unoptimized: imagem de post pendente só sai com a sessão da equipe (o otimizador busca sem cookies). */}
                            <Image
                                className="queue-card__image"
                                src={image.url}
                                width={image.width}
                                height={image.height}
                                alt={image.alt}
                                sizes="(min-width: 768px) 320px, 92vw"
                                unoptimized
                            />
                        </li>
                    ))}
                </ul>
            )}

            {mode === "reject" && (
                <div className="queue-card__reject">
                    <label className="queue-card__label" htmlFor={`${uid}-reason`}>
                        Motivo da reprovação
                    </label>
                    <select
                        id={`${uid}-reason`}
                        className="queue-card__select"
                        value={reason}
                        onChange={(event) => setReason(event.target.value as RejectionReason)}
                        aria-invalid={error && !reason ? true : undefined}
                    >
                        <option value="">Escolha…</option>
                        {(Object.keys(REJECTION_REASON_LABELS) as RejectionReason[]).map((key) => (
                            <option key={key} value={key}>
                                {REJECTION_REASON_LABELS[key]}
                            </option>
                        ))}
                    </select>
                    <p className="queue-card__hint">
                        {item.authorNickname ? "O autor recebe o motivo por notificação." : "Anônimo: o resultado aparece só pelo código de acompanhamento."}
                    </p>
                </div>
            )}

            {error && (
                <p className="queue-card__error" role="alert">
                    {error}
                </p>
            )}

            <div className="queue-card__actions">
                {mode === "idle" && (
                    <>
                        <Button variant="primary" size="small" onClick={() => approve(false)} isLoading={isPending}>
                            Aprovar
                        </Button>
                        <Button variant="secondary" size="small" onClick={() => setMode("edit")}>
                            Aprovar com ajustes
                        </Button>
                        <Button variant="tertiary" size="small" onClick={() => setMode("reject")}>
                            Reprovar
                        </Button>
                    </>
                )}
                {mode === "edit" && (
                    <>
                        <Button variant="primary" size="small" onClick={() => approve(true)} isLoading={isPending}>
                            Aprovar com ajustes
                        </Button>
                        <Button variant="tertiary" size="small" onClick={() => setMode("idle")}>
                            Cancelar
                        </Button>
                    </>
                )}
                {mode === "reject" && (
                    <>
                        <Button variant="danger" size="small" onClick={reject} isLoading={isPending}>
                            Confirmar reprovação
                        </Button>
                        <Button
                            variant="tertiary"
                            size="small"
                            onClick={() => {
                                setMode("idle");
                                setError(null);
                            }}
                        >
                            Cancelar
                        </Button>
                    </>
                )}
            </div>
            <p className="queue-card__hint">O modo (perfil ou Anônimo) não pode ser trocado pela equipe.</p>
        </article>
    );
}
