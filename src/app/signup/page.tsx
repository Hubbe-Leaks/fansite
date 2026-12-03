import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard/AuthCard";
import { SignupForm } from "@/components/AuthForms/AuthForms";

export const metadata: Metadata = {
    title: "Criar conta",
    description: "Crie sua conta no Leaks para comentar, curtir, ganhar insígnias e publicar com seu perfil.",
};

export default function SignupPage() {
    return (
        <AuthCard title="Criar conta" description="Ganhe insígnias e desbloqueie recompensas participando. Nada é vendido.">
            <SignupForm />
        </AuthCard>
    );
}
