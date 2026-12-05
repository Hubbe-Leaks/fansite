import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LeakScheduler } from "@/components/LeakScheduler/LeakScheduler";
import { services } from "@/lib/services";

export const metadata: Metadata = { title: "Posts LEAK" };

export default async function PanelLeaksPage() {
    // Só a conta oficial publica LEAK (o banco também confere).
    const viewer = await services.auth.getViewer();
    if (!viewer?.isOwner) {
        redirect("/panel");
    }

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Novo post LEAK</h1>
                <p className="panel__description">
                    Novidades que ainda não saíram no hotel. Publicado pelo perfil Leaks, com selo LEAK e, se quiser, teaser e data no
                    calendário.
                </p>
            </div>
            <LeakScheduler />
        </>
    );
}
