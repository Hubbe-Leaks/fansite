"use client";

import Link from "next/link";
import { useActionState } from "react";
import { lookupTracking, type TrackState } from "@/app/actions/tracking";
import { Button } from "@/components/Button/Button";
import { Tag } from "@/components/Tag/Tag";
import { TextField } from "@/components/TextField/TextField";
import { REJECTION_REASON_LABELS } from "@/lib/constants";

const INITIAL: TrackState = { status: null };

/** Formulário de consulta: o código vai no corpo do envio, não na URL. */
export function TrackForm() {
    const [state, action, isPending] = useActionState(lookupTracking, INITIAL);
    const status = state.status;

    return (
        <>
            <form className="track-form" action={action}>
                <TextField
                    label="Código de acompanhamento"
                    name="code"
                    placeholder="HL-7Q2K-M9XD"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    hint="Formato: HL- seguido de 8 letras ou números (o hífen do meio é opcional)."
                    error={state.error}
                    required
                />
                <Button type="submit" variant="primary" className="track-form__submit" isLoading={isPending}>
                    Consultar
                </Button>
            </form>

            {status && (
                <div className="track-result" role="status">
                    {status.status === "approved" && (
                        <>
                            <Tag variant="success">Aprovada</Tag>
                            <p className="track-result__text">
                                Sua publicação está no ar.{" "}
                                {status.postSlug && <Link href={`/post/${status.postSlug}`}>Ver publicação</Link>}
                            </p>
                        </>
                    )}
                    {status.status === "pending" && (
                        <>
                            <Tag variant="neutral">Na fila</Tag>
                            <p className="track-result__text">A equipe ainda está avaliando. Volte mais tarde.</p>
                        </>
                    )}
                    {status.status === "rejected" && (
                        <>
                            <Tag variant="danger">Reprovada</Tag>
                            <p className="track-result__text">
                                Motivo: {status.reason ? REJECTION_REASON_LABELS[status.reason] : "não informado"}. Confira as{" "}
                                <Link href="/faq?topic=rules">regras</Link> e tente de novo.
                            </p>
                        </>
                    )}
                    {status.status === "not_found" && (
                        <>
                            <Tag variant="neutral">Não encontrado</Tag>
                            <p className="track-result__text">
                                Não achamos o código <strong>{status.code}</strong>. Confira se digitou certo. Publicações não aprovadas são
                                apagadas após 30 dias.
                            </p>
                        </>
                    )}
                </div>
            )}
        </>
    );
}
