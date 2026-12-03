import type { Metadata } from "next";
import { LeakScheduler } from "@/components/LeakScheduler/LeakScheduler";

export const metadata: Metadata = { title: "Posts LEAK" };

export default function PanelLeaksPage() {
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
