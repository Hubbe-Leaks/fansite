import type { ReactNode } from "react";
import "./settings-card.css";

interface SettingsCardProps {
    title: string;
    description?: string;
    isDanger?: boolean;
    /** Nível do título; no perfil os cartões ficam sob um h2. */
    headingLevel?: "h2" | "h3";
    children: ReactNode;
}

/** Cartão de uma configuração: título, explicação curta e o formulário. */
export function SettingsCard({ title, description, isDanger = false, headingLevel: Heading = "h2", children }: SettingsCardProps) {
    return (
        <div className={`settings-card${isDanger ? " settings-card--danger" : ""}`}>
            <div className="settings-card__header">
                <Heading className="settings-card__title">{title}</Heading>
                {description && <p className="settings-card__description">{description}</p>}
            </div>
            {children}
        </div>
    );
}
