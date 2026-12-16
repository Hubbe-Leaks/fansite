import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsPanel } from "@/components/SettingsPanel/SettingsPanel";
import { services } from "@/lib/services";

export const metadata: Metadata = {
    title: "Configurações da conta",
    description: "E-mail, apelido, senha e seus dados.",
    robots: { index: false, follow: false },
};

export default async function SettingsPage() {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect("/login?redirectTo=/settings");
    }

    const nicknameChangesLeft = await services.account.nicknameChangesLeft(viewer.id);

    return <SettingsPanel viewer={viewer} nicknameChangesLeft={nicknameChangesLeft} />;
}
