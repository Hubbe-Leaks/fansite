import type { Metadata } from "next";
import { PostReportList } from "@/components/ReportList/PostReportList";
import { ReportList } from "@/components/ReportList/ReportList";
import { services } from "@/lib/services";
import { requireStaff } from "../requireStaff";

export const metadata: Metadata = { title: "Denúncias" };

export default async function PanelReportsPage() {
    const viewer = await requireStaff();
    const [postReports, commentReports] = await Promise.all([
        services.moderation.listPostReports(),
        services.moderation.listReports(),
    ]);

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Denúncias</h1>
                <p className="panel__description">
                    Publicações e comentários que a comunidade marcou. Com três denúncias o comentário fica escondido até alguém da equipe revisar.
                </p>
            </div>
            <div className="panel__section">
                <h2 className="panel__subtitle">
                    Publicações denunciadas
                </h2>
                <PostReportList initialReports={postReports} canDelete={viewer.role === "admin"} />
            </div>
            <div className="panel__section">
                <h2 className="panel__subtitle">
                    Comentários denunciados
                </h2>
                <ReportList initialReports={commentReports} />
            </div>
        </>
    );
}
