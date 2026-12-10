"use client";

import "./switch.css";

interface SwitchProps {
    /** Texto visível ao lado (também é o nome acessível). Ignorado quando há `stateLabels`. */
    label?: string;
    /**
     * Texto que muda com o lado (ex.: "@apelido" desligado, "Anônimo" ligado). Nesse caso o texto já diz o estado,
     * então vira um botão comum cujo nome é "<prefixo> <estado>. Trocar para <outro>" (inclui o texto visível, WCAG 2.5.3).
     */
    stateLabels?: { on: string; off: string; prefix: string };
    checked: boolean;
    onChange: (checked: boolean) => void;
    /** Bloqueado (ex.: deslogado só publica como Anônimo). Continua focável para o motivo ser anunciado. */
    isDisabled?: boolean;
    /** id de um texto que explica o efeito (aria-describedby). */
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
