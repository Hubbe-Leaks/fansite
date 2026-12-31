"use client";

import "./switch.css";

interface SwitchProps {
    label?: string;
    stateLabels?: { on: string; off: string; prefix: string };
    checked: boolean;
    onChange: (checked: boolean) => void;
    isDisabled?: boolean;
    describedBy?: string;
    /** Trilho preenchido com a cor de cada estado e bolinha branca (ex.: perfil azul, anônimo amarelo). */
    tones?: { off: SwitchTone; on: SwitchTone };
}

type SwitchTone = "primary" | "secondary";

/**
 * Botão liga/desliga. Ligado: bolinha cheia à direita. Desligado: bolinha vazada à esquerda.
 * O estado não depende só da cor (posição e preenchimento mudam).
 */
export function Switch({ label, stateLabels, checked, onChange, isDisabled = false, describedBy, tones }: SwitchProps) {
    const tone = tones ? (checked ? tones.on : tones.off) : null;
    const current = stateLabels ? (checked ? stateLabels.on : stateLabels.off) : label;
    const other = stateLabels ? (checked ? stateLabels.off : stateLabels.on) : null;

    return (
        <button
            type="button"
            role={stateLabels ? undefined : "switch"}
            className={["switch", checked && "switch--on", tone && `switch--${tone}`].filter(Boolean).join(" ")}
            aria-checked={stateLabels ? undefined : checked}
            aria-disabled={isDisabled || undefined}
            aria-describedby={describedBy}
            onClick={() => {
                if (!isDisabled) {
                    onChange(!checked);
                }
            }}
        >
            <span className={["switch__track", checked && "switch__track--on", tone && `switch__track--${tone}`].filter(Boolean).join(" ")} aria-hidden="true">
                <span className={["switch__thumb", checked && "switch__thumb--on", tone && "switch__thumb--light", tone === "secondary" && "switch__thumb--outlined"].filter(Boolean).join(" ")} />
            </span>
            <span className="switch__label">
                {stateLabels && <span className="visually-hidden">{stateLabels.prefix} </span>}
                {current}
                {other && !isDisabled && <span className="visually-hidden">. Trocar para {other}</span>}
            </span>
        </button>
    );
}
