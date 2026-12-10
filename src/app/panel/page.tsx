import type { Metadata } from "next";
import { ModerationQueue } from "@/components/ModerationQueue/ModerationQueue";
import { services } from "@/lib/services";
import { requireStaff } from "./requireStaff";

export const metadata: Metadata = { title: "Fila de publicações" };

export default async function PanelQueuePage() {
    await requireStaff();
    const items = await services.moderation.listQueue();

    return (
        <>
            <div className="panel__intro">
                <h1 className="panel__title">Fila de publicações</h1>
                <p className="panel__description">
                    Nova → Em análise → Aprovada ou Reprovada. Nas anônimas, ninguém da equipe vê quem publicou: o dado não existe.
                </p>
            </div>
            <ModerationQueue initialItems={items} />
        </>
    );
}
