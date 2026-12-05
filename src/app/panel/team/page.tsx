import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeamManager } from "@/components/TeamManager/TeamManager";
import { services } from "@/lib/services";

export const metadata: Metadata = { title: "Equipe" };

export default async function PanelTeamPage() {
    // Só a conta oficial Leaks gerencia a equipe (o banco também confere em set_member_role).
    const viewer = await services.auth.getViewer();
    if (!viewer?.isOwner) {
        redirect("/panel");
    }
    const staff = await services.team.listStaff();

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Equipe</h1>
                <p className="panel__description">
                    Dê ou retire acesso ao painel. Admins aprovam e reprovam publicações e cuidam das denúncias. Só esta conta pode
                    mudar a equipe e publicar posts LEAK.
                </p>
            </div>
            <TeamManager initialStaff={staff} />
        </>
    );
}
