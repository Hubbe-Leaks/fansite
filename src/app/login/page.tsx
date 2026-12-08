import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { LoginForm } from "@/components/AuthForms/AuthForms";

export const metadata: Metadata = {
    title: "Entrar",
    description: "Entre na sua conta do Leaks para curtir, comentar e publicar com seu perfil.",
    // Página de acesso não ajuda quem busca; o Google segue os links, mas não indexa.
    robots: { index: false, follow: true },
    alternates: { canonical: "/login" },
};

interface LoginPageProps {
    searchParams: Promise<{ redirectTo?: string; link?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
    const { redirectTo, link } = await searchParams;
    // Só aceita caminhos internos, para evitar redirecionamento aberto.
    const safeRedirect = redirectTo?.startsWith("/") && !redirectTo.startsWith("//") ? redirectTo : "/";

    return (
        <AuthCard title="Entrar" description="Entre para curtir, comentar e publicar com seu perfil. Não tem conta? Crie uma logo abaixo.">
            {link === "invalido" && (
                <p className="auth-card__alert" role="alert">
                    Esse link de confirmação é inválido ou expirou. Entre com seu e-mail e senha; se a conta ainda não foi confirmada,
                    crie o cadastro de novo para receber outro link.
                </p>
            )}
            <LoginForm redirectTo={safeRedirect} />
        </AuthCard>
    );
}

