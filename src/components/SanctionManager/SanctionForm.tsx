"use client";

import { useActionState, useId, useState } from "react";
import { applySanction, type SanctionFormState } from "@/app/actions/sanctions";
import { Button } from "@/components/Button/Button";
import { SANCTION_REASON_LABELS } from "@/lib/constants";
import { SEVERE_REASONS, type SanctionSuggestion } from "@/lib/sanctions";
import type { SanctionReason } from "@/types";
import "@/components/OptionCard/option-card.css";
import "./sanction-manager.css";

interface SanctionFormProps {
    userId: string;
    nickname: string;
    suggestion: SanctionSuggestion;
    isAdmin: boolean;
}

const CHOICES: { value: string; label: string; meta: string; adminOnly: boolean }[] = [
    { value: "notice", label: "Aviso", meta: "Só orientação. Não conta para a escada.", adminOnly: false },
    { value: "warning", label: "Advertência", meta: "Conta para a escada por 90 dias.", adminOnly: false },
    { value: "suspension-3", label: "Suspensão de 3 dias", meta: "Só leitura: não comenta, curte, reposta, vota nem publica com perfil.", adminOnly: false },
    { value: "suspension-7", label: "Suspensão de 7 dias", meta: "Só leitura por uma semana.", adminOnly: true },
    { value: "ban", label: "Banimento", meta: "A conta sai do site. Permanente até um admin desfazer.", adminOnly: true },
];

/** Valor do formulário para a sugestão da escada; se for só de admin e quem aplica é editor, cai na maior opção permitida. */
function initialChoice(suggestion: SanctionSuggestion, isAdmin: boolean): string {
    const value = suggestion.type === "suspension" ? `suspension-${suggestion.days ?? 3}` : suggestion.type;
    const choice = CHOICES.find((item) => item.value === value);
    return choice && (!choice.adminOnly || isAdmin) ? value : "suspension-3";
}

/**
 * Formulário de punição: tipo (com o próximo degrau da escada já marcado), motivo e detalhe.
 * Opções só de admin aparecem travadas para editores; banimento pede confirmação (prevenção de erro).
 */
export function SanctionForm({ userId, nickname, suggestion, isAdmin }: SanctionFormProps) {
    const uid = useId();
    const [state, formAction, isPending] = useActionState<SanctionFormState, FormData>(applySanction, {});
    const suggested = initialChoice(suggestion, isAdmin);
    const [choice, setChoice] = useState(suggested);
    const [lastSuggested, setLastSuggested] = useState(suggested);
    if (suggested !== lastSuggested) {
        setLastSuggested(suggested);
        setChoice(suggested);
    }
    const [reason, setReason] = useState<SanctionReason | "">("");
    const isBan = choice === "ban";
    const isSevere = reason !== "" && SEVERE_REASONS.includes(reason);

    return (
        <form className="sanction-manager__form" action={formAction} noValidate>
            <input type="hidden" name="userId" value={userId} />

            <fieldset className="sanction-manager__fieldset" aria-describedby={state.fieldErrors?.choice ? `${uid}-choice-error` : undefined}>
                <legend className="sanction-manager__legend">Punição para @{nickname}</legend>
                <div className="sanction-manager__choices">
                    {CHOICES.map((item) => {
                        const isLocked = item.adminOnly && !isAdmin;
                        const isChecked = choice === item.value;
                        return (
                            <label
                                key={item.value}
                                className={`option-card${isLocked ? " option-card--locked" : ""}${isChecked ? " option-card--checked" : ""}`}
                            >
                                <input
                                    className="option-card__input"
                                    type="radio"
                                    name="choice"
                                    value={item.value}
                                    checked={isChecked}
                                    disabled={isLocked}
                                    onChange={() => setChoice(item.value)}
                                />
                                <span className="option-card__content">
                                    <span className="option-card__label">{item.label}</span>
                                    <span className="option-card__meta">{isLocked ? "Só admin pode aplicar." : item.meta}</span>
                                </span>
                            </label>
                        );
                    })}
                </div>
                {state.fieldErrors?.choice && (
                    <p id={`${uid}-choice-error`} className="sanction-manager__error">
                        {state.fieldErrors.choice}
                    </p>
                )}
            </fieldset>

            <div className="sanction-manager__field">
                <label className="sanction-manager__label" htmlFor={`${uid}-reason`}>
                    Motivo
                </label>
                <select
                    id={`${uid}-reason`}
                    name="reason"
                    className="sanction-manager__select"
                    value={reason}
                    onChange={(event) => setReason(event.target.value as SanctionReason)}
                    aria-invalid={state.fieldErrors?.reason ? true : undefined}
                    aria-describedby={state.fieldErrors?.reason ? `${uid}-reason-error` : undefined}
                >
                    <option value="">Escolha o motivo</option>
                    {(Object.keys(SANCTION_REASON_LABELS) as SanctionReason[]).map((key) => (
                        <option key={key} value={key}>
                            {SANCTION_REASON_LABELS[key]}
                        </option>
                    ))}
                </select>
                {isSevere && (
                    <p className="sanction-manager__hint">Motivo grave: pode pular a escada (suspensão de 7 dias ou banimento, com um admin).</p>
                )}
                {state.fieldErrors?.reason && (
                    <p id={`${uid}-reason-error`} className="sanction-manager__error">
                        {state.fieldErrors.reason}
                    </p>
                )}
            </div>

            <div className="sanction-manager__field">
                <label className="sanction-manager__label" htmlFor={`${uid}-details`}>
                    Detalhe {reason === "other" ? "(obrigatório)" : "(opcional)"}
                </label>
                <textarea
                    id={`${uid}-details`}
                    name="details"
                    className="sanction-manager__textarea"
                    rows={3}
                    maxLength={500}
                    aria-invalid={state.fieldErrors?.details ? true : undefined}
                    aria-describedby={`${uid}-details-hint${state.fieldErrors?.details ? ` ${uid}-details-error` : ""}`}
                />
                <p id={`${uid}-details-hint`} className="sanction-manager__hint">
                    A pessoa vê este texto no aviso. Até 500 caracteres.
                </p>
                {state.fieldErrors?.details && (
                    <p id={`${uid}-details-error`} className="sanction-manager__error">
                        {state.fieldErrors.details}
                    </p>
                )}
            </div>

            {isBan && (
                <div className="sanction-manager__field">
                    <label className="sanction-manager__confirm">
                        <input className="sanction-manager__checkbox" type="checkbox" name="confirm" />
                        Confirmo que quero banir @{nickname}.
                        {reason === "farm" ? " As insígnias da conta também serão retiradas." : ""}
                    </label>
                    {state.fieldErrors?.confirm && <p className="sanction-manager__error">{state.fieldErrors.confirm}</p>}
                </div>
            )}

            <div className="sanction-manager__actions">
                <Button type="submit" variant={isBan ? "danger" : "primary"} size="small" isLoading={isPending}>
                    {isBan ? "Banir conta" : "Aplicar punição"}
                </Button>
                <p className="sanction-manager__status" role="status">
                    {state.ok ? state.message : ""}
                </p>
            </div>
            {state.error && (
                <p className="sanction-manager__error" role="alert">
                    {state.error}
                </p>
            )}
        </form>
    );
}
