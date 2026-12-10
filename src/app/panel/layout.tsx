import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PanelNav } from "@/components/PanelNav/PanelNav";
import { requireStaff } from "./requireStaff";
import "./panel.css";

export const metadata: Metadata = {
    title: { default: "Painel da equipe", template: "%s · Painel · Leaks" },
    robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: ReactNode }) {
    const viewer = await requireStaff();

    return (
        <section className="panel">
            <div className="panel__container">
                <div className="panel__header">
                    <p className="panel__eyebrow">Painel da equipe</p>
                    <PanelNav role={viewer.role} isOwner={viewer.isOwner} />
                </div>
                <div className="panel__content">{children}</div>
            </div>
        </section>
    );
}
