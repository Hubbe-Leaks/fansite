import type { ReactNode } from "react";
import "./tag.css";

export type TagVariant = "leak" | "category" | "rare" | "pinned" | "neutral" | "success" | "danger";

interface TagProps {
    variant: TagVariant;
    children: ReactNode;
    icon?: ReactNode;
}

/** Selo/etiqueta. "leak" é o único uso do Laranja na interface. */
export function Tag({ variant, children, icon }: TagProps) {
    return (
        <span className={`tag tag--${variant}`}>
            {icon && (
                <span className="tag__icon" aria-hidden="true">
                    {icon}
                </span>
            )}
            {children}
        </span>
    );
}
