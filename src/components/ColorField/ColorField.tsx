"use client";

import "./color-field.css";

interface ColorFieldProps {
    id: string;
    label: string;
    /** Cor atual (#rrggbb). */
    value: string;
    onChange: (hex: string) => void;
    /** Texto no lugar do código da cor (ex.: "Padrão do tema" quando nada foi escolhido). */
    valueLabel?: string;
}

/** Seletor de cor circular (o mesmo da cor do nick): o círculo é a cor; ao lado, o nome e o código. */
export function ColorField({ id, label, value, onChange, valueLabel }: ColorFieldProps) {
    return (
        <div className="color-field">
            <input id={id} className="color-field__input" type="color" value={value} onChange={(event) => onChange(event.target.value.toLowerCase())} />
            <label className="color-field__label" htmlFor={id}>
                {label}
                <span className="color-field__hex">{valueLabel ?? value.toUpperCase()}</span>
            </label>
        </div>
    );
}
