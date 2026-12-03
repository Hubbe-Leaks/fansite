import { useId, type ComponentPropsWithoutRef } from "react";
import "./text-field.css";

interface TextFieldProps extends Omit<ComponentPropsWithoutRef<"input">, "id" | "className"> {
    label: string;
    hint?: string;
    error?: string;
}

/** Campo de texto com rótulo visível, dica e erro associados (WCAG 1.3.1, 3.3.1, 3.3.2). */
export function TextField({ label, hint, error, required, ...inputProps }: TextFieldProps) {
    const id = useId();
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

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
            <input
                {...inputProps}
                id={id}
                required={required}
                className={`text-field__input${error ? " text-field__input--invalid" : ""}`}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
            />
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
