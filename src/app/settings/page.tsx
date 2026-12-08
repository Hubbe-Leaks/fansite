import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsPanel } from "@/components/SettingsPanel/SettingsPanel";
import { services } from "@/lib/services";

export const metadata: Metadata = {
    title: "Configurações da conta",
    description: "E-mail, apelido, senha, conta do hotel e seus dados.",
    robots: { index: false, follow: false },
};

export default async function SettingsPage() {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect("/login?redirectTo=/settings");
    }

    return <SettingsPanel viewer={viewer} />;
}
