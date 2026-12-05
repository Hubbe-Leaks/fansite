import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { PanelNav } from "@/components/PanelNav/PanelNav";
import { services } from "@/lib/services";
import "./panel.css";

export const metadata: Metadata = {
    title: { default: "Painel da equipe", template: "%s · Painel · Leaks" },
    robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: ReactNode }) {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect("/login?redirectTo=/panel");
    }
    if (viewer.role !== "editor" && viewer.role !== "admin") {
        redirect("/");
    }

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
