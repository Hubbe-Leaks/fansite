import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { ResetPasswordForm } from "@/components/AuthForms/PasswordForms";
import { services } from "@/lib/services";

export const metadata: Metadata = {
    title: "Criar senha nova",
    robots: { index: false, follow: false },
};

/** Tela aberta pelo link do e-mail de redefinição: só funciona com a sessão criada por esse link. */
export default async function ResetPasswordPage() {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        redirect("/forgot-password?link=invalido");
    }

    return (
        <AuthCard title="Criar senha nova" description={`Escolha uma senha nova para a conta @${viewer.nickname}.`}>
            <ResetPasswordForm />
        </AuthCard>
    );
}
