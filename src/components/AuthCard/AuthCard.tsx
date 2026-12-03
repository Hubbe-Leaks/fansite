import type { ReactNode } from "react";
import "./auth-card.css";

interface AuthCardProps {
    title: string;
    description: string;
    children: ReactNode;
}

/** Seção centralizada usada por login e cadastro. */
export function AuthCard({ title, description, children }: AuthCardProps) {
    return (
        <section className="auth-card">
            <div className="auth-card__container">
                <div className="auth-card__panel">
                    <div className="auth-card__header">
                        <h1 className="auth-card__title">{title}</h1>
                        <p className="auth-card__description">{description}</p>
                    </div>
                    {children}
                </div>
            </div>
        </section>
    );
}
