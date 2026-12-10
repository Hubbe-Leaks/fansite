"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from "react";
import "./button.css";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "danger";

type BaseProps = {
    variant?: ButtonVariant;
    size?: "default" | "small";
    fullWidth?: boolean;
    isLoading?: boolean;
    /** Desativa sem remover do foco (aria-disabled), para a legenda continuar acessível. */
    isDisabled?: boolean;
    /**
     * Estado selecionado (botão de alternar ou opção ativa). Em <button> vira aria-pressed;
     * em link vira aria-current="page". Sem a prop, o botão não é de alternar.
     */
    isSelected?: boolean;
    icon?: ReactNode;
    className?: string;
    children: ReactNode;
};

type ButtonAsButton = BaseProps &
    Omit<ComponentPropsWithoutRef<"button">, "className" | "children" | "disabled"> & {
        href?: undefined;
    };

type ButtonAsLink = BaseProps &
    Omit<ComponentPropsWithoutRef<typeof Link>, "className" | "children"> & {
        href: string;
    };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function buildButtonClassName({
    variant = "primary",
    size = "default",
    fullWidth = false,
    isLoading = false,
    className,
}: Pick<BaseProps, "variant" | "size" | "fullWidth" | "isLoading" | "className">): string {
    return [
        "button",
        `button--${variant}`,
        size === "small" && "button--small",
        fullWidth && "button--full",
        isLoading && "button--loading",
        className,
    ]
        .filter(Boolean)
        .join(" ");
}

export function Button(props: ButtonProps) {
    const { variant, size, fullWidth, isLoading, isDisabled, isSelected, icon, className, children, ...rest } = props;
    const classes = buildButtonClassName({ variant, size, fullWidth, isLoading, className });

    const content = (
        <>
            {isLoading ? (
                <span className="button__spinner" aria-hidden="true" />
            ) : (
                icon && (
                    <span className="button__icon" aria-hidden="true">
                        {icon}
                    </span>
                )
            )}
            <span>{children}</span>
        </>
    );

    if (rest.href !== undefined) {
        return (
            <Link {...(rest as ButtonAsLink)} className={classes} aria-current={isSelected ? "page" : undefined}>
                {content}
            </Link>
        );
    }

    const { onClick, type = "button", ...buttonRest } = rest as ButtonAsButton;
    const blocked = isDisabled || isLoading;

    function handleClick(event: MouseEvent<HTMLButtonElement>) {
        if (blocked) {
            event.preventDefault();
            return;
        }
        onClick?.(event);
    }

    return (
        <button
            {...buttonRest}
            type={type}
            className={classes}
            aria-disabled={blocked || undefined}
            aria-pressed={isSelected}
            aria-busy={isLoading || undefined}
            onClick={handleClick}
        >
            {content}
        </button>
    );
}
