import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { LOG_SEEN_COOKIE } from "@/lib/panel";
import { Avatar } from "@/components/Avatar/Avatar";
import { NickName } from "@/components/NickName/NickName";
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
    const roleLabel = viewer.isOwner ? "Conta oficial Leaks" : viewer.role === "admin" ? "Admin" : "Editor";

    return (
        <section className="panel">
            <div className="panel__container">
                <aside className="panel__sidebar" aria-label="Painel da equipe">
                    <p className="panel__eyebrow">Painel da equipe</p>
                    <div className="panel__identity">
                        <Avatar nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} imageUrl={viewer.avatarUrl} />
                        <div className="panel__identity-text">
                            <NickName nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} />
                            <p className="panel__role">Você está como {roleLabel}.</p>
                        </div>
                    </div>
                    <PanelNav isOwner={viewer.isOwner} counts={counts} />
                </aside>
                <div className="panel__content">{children}</div>
            </div>
        </section>
    );
}
