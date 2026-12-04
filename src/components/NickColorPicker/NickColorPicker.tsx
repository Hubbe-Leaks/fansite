"use client";

import { useId, useState, useTransition, type CSSProperties } from "react";
import { saveNickColor, type NickChoice } from "@/app/actions/profile";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { NICK_REWARDS } from "@/lib/constants";
import { isPaintedNick, themed } from "@/lib/nickColor";
import type { Viewer } from "@/types";
import "@/components/OptionCard/option-card.css";
import "./nick-color-picker.css";

type Mode = "default" | "custom" | "glow" | "gradient";

/** Cor inicial do seletor quando a pessoa ainda não escolheu nenhuma. */
const DEFAULT_SOLID = "#21b4f3";

/** Cores iniciais do degradê quando a pessoa ainda não escolheu nenhuma. */
const DEFAULT_GRADIENT = { from: "#f7a21b", to: "#b45cff" };

interface NickColorPickerProps {
    viewer: Viewer;
}

/**
 * Escolha da cor do nick. Cor sólida livre e gradiente são recompensas; bloqueadas mostram como desbloquear.
 * A prévia mostra o resultado nos dois temas, já com o tom ajustado para manter 4.5:1 (WCAG AA).
 */
export function NickColorPicker({ viewer }: NickColorPickerProps) {
    const uid = useId();
    const isStaff = viewer.role !== "member";
    const initialMode: Mode = isPaintedNick(viewer.nickColor) ? viewer.nickColor : "default";
    const [mode, setMode] = useState<Mode>(initialMode);
    // A cor sólida é compartilhada entre os níveis 1 e 2: trocar de nível mantém a cor escolhida.
    const [solid, setSolid] = useState(
        (viewer.nickColor === "custom" || viewer.nickColor === "glow") && viewer.nickPaint ? viewer.nickPaint.from : DEFAULT_SOLID,
    );
    const [from, setFrom] = useState(viewer.nickColor === "gradient" && viewer.nickPaint ? viewer.nickPaint.from : DEFAULT_GRADIENT.from);
    const [to, setTo] = useState(
        viewer.nickColor === "gradient" && viewer.nickPaint?.to ? viewer.nickPaint.to : DEFAULT_GRADIENT.to,
    );
    const [status, setStatus] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
    const [isSaving, startSaving] = useTransition();

    if (isStaff) {
        return (
            <p className="nick-picker__note">
                <Icon name="info" size={18} className="nick-picker__note-icon" />
                Contas da equipe usam a cor e o selo próprios da equipe, que ninguém desbloqueia.
            </p>
        );
    }

    const modes: { value: Mode; title: string; description: string; unlocked: boolean }[] = [
        { value: "default", title: "Padrão", description: "Cor normal do texto.", unlocked: true },
        {
            value: "custom",
            title: NICK_REWARDS.solid.label,
            description: viewer.rewards.solidColor ? "Nível 1 · Escolha qualquer cor." : `Nível 1 · Bloqueada: ${NICK_REWARDS.solid.requirement}.`,
            unlocked: viewer.rewards.solidColor,
        },
        {
            value: "glow",
            title: NICK_REWARDS.glow.label,
            description: viewer.rewards.glowColor ? "Nível 2 · Cor sólida com brilho." : `Nível 2 · Bloqueada: ${NICK_REWARDS.glow.requirement}.`,
            unlocked: viewer.rewards.glowColor,
        },
        {
            value: "gradient",
            title: NICK_REWARDS.gradient.label,
            description: viewer.rewards.gradientColor
                ? "Nível 3 · Degradê com brilho."
                : `Nível 3 · Bloqueada: ${NICK_REWARDS.gradient.requirement}.`,
            unlocked: viewer.rewards.gradientColor,
        },
    ];

    function save() {
        const choice: NickChoice =
            mode === "custom" || mode === "glow"
                ? { kind: mode, from: solid }
                : mode === "gradient"
                  ? { kind: "gradient", from, to }
                  : { kind: "default" };
        setStatus(null);
        startSaving(async () => {
            const result = await saveNickColor(choice);
            setStatus(result.ok ? { kind: "ok", message: "Cor do nick salva! Ela já aparece no site." } : { kind: "error", message: result.error ?? "Não foi possível salvar." });
        });
    }

    return (
        <div className="nick-picker">
            <fieldset className="nick-picker__modes">
                <legend className="visually-hidden">Tipo de cor do nick</legend>
                {modes.map((option) => (
                    <label
                        key={option.value}
                        className={`option-card${option.unlocked ? "" : " option-card--locked"}${mode === option.value ? " option-card--checked" : ""}`}
                    >
                        <input
                            className="option-card__input"
                            type="radio"
                            name={`${uid}-mode`}
                            value={option.value}
                            checked={mode === option.value}
                            disabled={!option.unlocked}
                            onChange={() => setMode(option.value)}
                        />
                        <span className="option-card__content">
                            <span className="option-card__label">{option.title}</span>
                            {option.value === "gradient" && <span className="nick-picker__premium">Recompensa máxima</span>}
                            <span className="option-card__meta">{option.description}</span>
                        </span>
                        {!option.unlocked && <Icon name="lock" size={18} className="nick-picker__lock" />}
                    </label>
                ))}
            </fieldset>

            {(mode === "custom" || mode === "glow") && (
                <div className="nick-picker__section">
                    <ColorInput id={`${uid}-solid-custom`} label="Escolha a cor" value={solid} onChange={setSolid} />
                </div>
            )}

            {mode === "gradient" && (
                <div className="nick-picker__section">
                    <div className="nick-picker__pair">
                        <ColorInput id={`${uid}-from`} label="Cor inicial" value={from} onChange={setFrom} />
                        <ColorInput id={`${uid}-to`} label="Cor final" value={to} onChange={setTo} />
                    </div>
                </div>
            )}

            <Preview nickname={viewer.nickname} mode={mode} solid={solid} from={from} to={to} />

            <div className="nick-picker__actions">
                <Button variant="primary" onClick={save} isLoading={isSaving} className="nick-picker__save">
                    Salvar cor do nick
                </Button>
                <p className={`nick-picker__status${status?.kind === "error" ? " nick-picker__status--error" : ""}`} role="status">
                    {status?.message}
                </p>
            </div>
        </div>
    );
}

function ColorInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (hex: string) => void }) {
    return (
        <div className="nick-picker__color">
            <input id={id} className="nick-picker__color-input" type="color" value={value} onChange={(event) => onChange(event.target.value)} />
            <label className="nick-picker__color-label" htmlFor={id}>
                {label}
                <span className="nick-picker__hex">{value.toUpperCase()}</span>
            </label>
        </div>
    );
}

/** Prévia lado a lado nos dois temas, com as cores já ajustadas para contraste. */
function Preview({ nickname, mode, solid, from, to }: { nickname: string; mode: Mode; solid: string; from: string; to: string }) {
    const themes = [
        { key: "dark" as const, label: "No tema escuro" },
        { key: "light" as const, label: "No tema claro" },
    ];
    const isAdjusted =
        mode === "custom" || mode === "glow"
            ? themed(solid).dark !== solid || themed(solid).light !== solid
            : mode === "gradient"
              ? [from, to].some((hex) => themed(hex).dark !== hex || themed(hex).light !== hex)
              : false;

    return (
        <div className="nick-picker__preview">
            <p className="nick-picker__title">Prévia</p>
            <div className="nick-picker__preview-grid">
                {themes.map((theme) => {
                    const style: CSSProperties =
                        mode === "custom"
                            ? { color: themed(solid)[theme.key] }
                            : mode === "glow"
                              ? { color: themed(solid)[theme.key], textShadow: `0 0 6px ${themed(solid)[theme.key]}a6` }
                              : mode === "gradient"
                                ? {
                                      backgroundImage: `linear-gradient(90deg, ${themed(from)[theme.key]}, ${themed(to)[theme.key]})`,
                                      WebkitBackgroundClip: "text",
                                      backgroundClip: "text",
                                      WebkitTextFillColor: "transparent",
                                      filter: `drop-shadow(-1px 0 4px ${themed(from)[theme.key]}8c) drop-shadow(1px 0 4px ${themed(to)[theme.key]}8c)`,
                                  }
                                : {};
                    return (
                        <div key={theme.key} className={`nick-picker__sample nick-picker__sample--${theme.key}`}>
                            <span className="nick-picker__sample-label">{theme.label}</span>
                            <span className="nick-picker__sample-nick" style={style}>
                                @{nickname}
                            </span>
                        </div>
                    );
                })}
            </div>
            {isAdjusted && (
                <p className="nick-picker__hint">
                    <Icon name="info" size={16} className="nick-picker__note-icon" />
                    Ajustamos o tom automaticamente em cada tema para o nick continuar legível (contraste mínimo 4.5:1).
                </p>
            )}
        </div>
    );
}
