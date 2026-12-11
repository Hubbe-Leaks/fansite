"use client";

import { useId, useState, type ComponentPropsWithoutRef } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./text-field.css";

interface TextFieldProps extends Omit<ComponentPropsWithoutRef<"input">, "id" | "className"> {
    label: string;
    hint?: string;
    error?: string;
}

/**
 * Campo de texto com rótulo visível, dica e erro associados (WCAG 1.3.1, 3.3.1, 3.3.2).
 * Campos de senha ganham o botão de olho para mostrar ou ocultar o que foi digitado.
 */
export function TextField({ label, hint, error, required, type, ...inputProps }: TextFieldProps) {
    const id = useId();
    const [isRevealed, setIsRevealed] = useState(false);
    const isPassword = type === "password";
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

    const input = (
        <input
            {...inputProps}
            id={id}
            type={isPassword && isRevealed ? "text" : type}
            required={required}
            className={`text-field__input${error ? " text-field__input--invalid" : ""}${isPassword ? " text-field__input--password" : ""}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
        />
    );

    return (
        <div className="text-field">
            <label className="text-field__label" htmlFor={id}>
                {label}
                {required && (
                    <span className="text-field__required" aria-hidden="true">
                        {" "}
                        *
                    </span>
                )}
            </label>
            {isPassword ? (
                <div className="text-field__control">
                    {input}
                    <button
                        type="button"
                        className="text-field__reveal"
                        aria-label={isRevealed ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
                        aria-pressed={isRevealed}
                        aria-controls={id}
                        data-tooltip={isRevealed ? "Ocultar senha" : "Mostrar senha"}
                        onClick={() => setIsRevealed((value) => !value)}
                    >
                        <Icon name={isRevealed ? "eye-off" : "eye"} size={20} />
                    </button>
                </div>
            ) : (
                input
            )}
            {hint && (
                <p id={hintId} className="text-field__hint">
                    {hint}
                </p>
            )}
            {error && (
                <p id={errorId} className="text-field__error">
                    {error}
                </p>
            )}
        </div>
    );
}
