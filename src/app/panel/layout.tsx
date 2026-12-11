import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { LOG_SEEN_COOKIE } from "@/lib/panel";
import { PanelNav } from "@/components/PanelNav/PanelNav";
import { services } from "@/lib/services";
import { requireStaff } from "./requireStaff";
import "./panel.css";

export const metadata: Metadata = {
    title: { default: "Painel da equipe", template: "%s · Painel · Leaks" },
    robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: ReactNode }) {
    const viewer = await requireStaff();
    const store = await cookies();
    const logSeen = store.get(LOG_SEEN_COOKIE)?.value;
    const since = logSeen && !Number.isNaN(Date.parse(logSeen)) ? logSeen : new Date(Date.now() - 86_400_000).toISOString();
    const counts = await services.moderation.counts(viewer.id, since);

    return (
        <section className="panel">
            <div className="panel__container">
                <div className="panel__header">
                    <p className="panel__eyebrow">Painel da equipe</p>
                    <PanelNav role={viewer.role} isOwner={viewer.isOwner} counts={counts} />
                </div>
                <div className="panel__content">{children}</div>
            </div>
        </section>
    );
}
