"use client";

import { LIKE_HEART_URL } from "@/lib/badgeIcons";
import { useId, useState, useTransition } from "react";
import { saveLikeStyle } from "@/app/actions/profile";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { isLikeStyleUnlocked, LIKE_STYLE_OPTIONS, SUPER_LIKE_LOOKS } from "@/lib/constants";
import type { LikeStyle } from "@/types";
import "@/components/OptionCard/option-card.css";
import "./like-style-picker.css";

interface LikeStylePickerProps {
    current: LikeStyle;
    badgeCount: number;
}

/** Escolha da curtida personalizada. As bloqueadas mostram a insígnia que libera cada uma. */
export function LikeStylePicker({ current, badgeCount }: LikeStylePickerProps) {
    const uid = useId();
    const [style, setStyle] = useState<LikeStyle>(current);
    const [status, setStatus] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
    const [isSaving, startSaving] = useTransition();

    function save() {
        setStatus(null);
        startSaving(async () => {
            const result = await saveLikeStyle(style);
            setStatus(result.ok ? { kind: "ok", message: "Curtida personalizada salva!" } : { kind: "error", message: result.error ?? "Não foi possível salvar." });
        });
    }

    return (
        <div className="like-style-picker">
            <fieldset className="like-style-picker__options">
                <legend className="visually-hidden">Escolha o estilo de curtida</legend>
                {LIKE_STYLE_OPTIONS.map((option) => {
                    const unlocked = isLikeStyleUnlocked(option.value, badgeCount);
                    return (
                        <label
                            key={option.value}
                            className={`option-card${unlocked ? "" : " option-card--locked"}${style === option.value ? " option-card--checked" : ""}`}
                        >
                            <input
                                className="option-card__input"
                                type="radio"
                                name={`${uid}-like`}
                                value={option.value}
                                checked={style === option.value}
                                disabled={!unlocked}
                                onChange={() => setStyle(option.value)}
                            />
                            {option.value === "default" ? (
                                // eslint-disable-next-line @next/next/no-img-element -- emblema pequeno já otimizado em WebP
                                <img className="like-style-picker__icon" src={LIKE_HEART_URL} width={20} height={20} alt="" />
                            ) : (
                                <Icon
                                    name={SUPER_LIKE_LOOKS[option.value].icon}
                                    size={20}
                                    filled={SUPER_LIKE_LOOKS[option.value].icon !== "search"}
                                    className={`like-style-picker__icon like-style-picker__icon--${option.value.replace("_", "-")}`}
                                />
                            )}
                            <span className="option-card__content">
                                <span className="option-card__label">{option.label}</span>
                                <span className="option-card__meta">
                                    {option.value === "default" ? "Sem super curtida" : unlocked ? "Desbloqueada" : `Bloqueada: ${option.unlock}`}
                                </span>
                            </span>
                            {!unlocked && <Icon name="lock" size={18} className="like-style-picker__lock" />}
                        </label>
                    );
                })}
            </fieldset>
            <div className="like-style-picker__actions">
                <Button variant="primary" onClick={save} isLoading={isSaving} className="like-style-picker__save">
                    Salvar curtida
                </Button>
                <p className={`like-style-picker__status${status?.kind === "error" ? " like-style-picker__status--error" : ""}`} role="status">
                    {status?.message}
                </p>
            </div>
        </div>
    );
}
