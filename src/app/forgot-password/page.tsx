import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { ForgotPasswordForm } from "@/components/AuthForms/PasswordForms";

export const metadata: Metadata = {
    title: "Esqueci minha senha",
    description: "Receba por e-mail um link para criar uma senha nova na sua conta do Leaks.",
    robots: { index: false, follow: true },
    alternates: { canonical: "/forgot-password" },
};

interface ForgotPasswordPageProps {
    searchParams: Promise<{ link?: string }>;
}

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
    const { link } = await searchParams;

    return (
        <AuthCard title="Esqueci minha senha" description="Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.">
            {link === "invalido" && (
                <p className="auth-card__alert" role="alert">
                    Esse link é inválido ou já venceu (ele vale por 1 hora e só pode ser usado uma vez). Peça um novo abaixo.
                </p>
            )}
            <ForgotPasswordForm />
        </AuthCard>
    );
}
