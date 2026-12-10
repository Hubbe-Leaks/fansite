"use client";

import "./switch.css";

interface SwitchProps {
    label?: string;
    stateLabels?: { on: string; off: string; prefix: string };
    checked: boolean;
    onChange: (checked: boolean) => void;
    isDisabled?: boolean;
    describedBy?: string;
}

/**
 * Botão liga/desliga. Ligado: bolinha cheia à direita. Desligado: bolinha vazada à esquerda.
 * O estado não depende só da cor (posição e preenchimento mudam).
 */
export function Switch({ label, stateLabels, checked, onChange, isDisabled = false, describedBy }: SwitchProps) {
    const current = stateLabels ? (checked ? stateLabels.on : stateLabels.off) : label;
    const other = stateLabels ? (checked ? stateLabels.off : stateLabels.on) : null;

    return (
        <button
            type="button"
            role={stateLabels ? undefined : "switch"}
            className={checked ? "switch switch--on" : "switch"}
            aria-checked={stateLabels ? undefined : checked}
            aria-disabled={isDisabled || undefined}
            aria-describedby={describedBy}
            onClick={() => {
                if (!isDisabled) {
                    onChange(!checked);
                }
            }}
        >
            <span className={checked ? "switch__track switch__track--on" : "switch__track"} aria-hidden="true">
                <span className={checked ? "switch__thumb switch__thumb--on" : "switch__thumb"} />
            </span>
            <span className="switch__label">
                {stateLabels && <span className="visually-hidden">{stateLabels.prefix} </span>}
                {current}
                {other && !isDisabled && <span className="visually-hidden">. Trocar para {other}</span>}
            </span>
        </button>
    );
}
