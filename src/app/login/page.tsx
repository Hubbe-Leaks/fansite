import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { LoginForm } from "@/components/AuthForms/AuthForms";

export const metadata: Metadata = {
    title: "Entrar",
    description: "Entre na sua conta do Leaks para curtir, comentar e publicar com seu perfil.",
};

interface LoginPageProps {
    searchParams: Promise<{ redirectTo?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
    const { redirectTo } = await searchParams;
    // Só aceita caminhos internos, para evitar redirecionamento aberto.
    const safeRedirect = redirectTo?.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : "/";

    return (
        <AuthCard title="Entrar" description="Entre para curtir, comentar e publicar com seu perfil. Não tem conta? Crie uma logo abaixo.">
            <LoginForm redirectTo={safeRedirect} />
        </AuthCard>
    );
}
