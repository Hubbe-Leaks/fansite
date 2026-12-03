import type { Metadata } from "next";
import { ReportList } from "@/components/ReportList/ReportList";
import { services } from "@/lib/services";

export const metadata: Metadata = { title: "Denúncias" };

export default async function PanelReportsPage() {
    const reports = await services.moderation.listReports();

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Comentários denunciados</h1>
                <p className="panel__description">Com três denúncias o comentário fica escondido até alguém da equipe revisar.</p>
            </div>
            <ReportList initialReports={reports} />
        </>
    );
}
