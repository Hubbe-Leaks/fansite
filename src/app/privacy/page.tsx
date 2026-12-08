import type { Metadata } from "next";
import Link from "next/link";
import { ContentBlock, ContentPage } from "@/components/ContentPage/ContentPage";

export const metadata: Metadata = {
    title: "Política de Privacidade",
    description:
        "Política de Privacidade do Leaks: o que guardamos, por quanto tempo e como pedir cópia ou exclusão dos seus dados, conforme a LGPD.",
    alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
    return (
        <ContentPage title="Política de Privacidade" intro="Simples e direto: o que guardamos, por quê e como você controla seus dados.">
            <ContentBlock title="O que guardamos">
                <ul className="content-page__list">
                    <li>E-mail, apelido e senha (a senha só como hash, nunca em texto).</li>
                    <li>Publicações feitas com perfil, ligadas ao autor.</li>
                    <li>Curtidas e comentários.</li>
                    <li>Se você vincular, os dados públicos da sua conta do hotel.</li>
                </ul>
            </ContentBlock>

            <ContentBlock title="O que nunca guardamos">
                <ul className="content-page__list">
                    <li>Autor, IP ou sessão de publicações anônimas.</li>
                    <li>Metadados das imagens enviadas (as imagens são recriadas sem EXIF e com nome aleatório).</li>
                </ul>
                <p className="content-page__highlight">
                    Veja os detalhes em <Link href="/faq?topic=anonymity">Como garantimos o anonimato</Link>.
                </p>
            </ContentBlock>

            <ContentBlock title="Por quanto tempo">
                <ul className="content-page__list">
                    <li>Publicações não aprovadas são apagadas após 30 dias.</li>
                    <li>Dados de contas excluídas são apagados em até 30 dias.</li>
                </ul>
            </ContentBlock>

            <ContentBlock title="Seus direitos (LGPD)">
                <p className="content-page__text">
                    Em <Link href="/settings">Configurações</Link> você pode baixar uma cópia dos seus dados e excluir sua conta. Ao
                    excluir, seus comentários e publicações com perfil ficam com o autor “Conta excluída”, sem link para perfil.
                    Publicações anônimas não mudam, porque nunca estiveram ligadas à sua conta.
                </p>
            </ContentBlock>

            <ContentBlock title="Idade mínima">
                <p className="content-page__text">É preciso ter 16 anos ou mais para criar conta. Ler o feed não exige conta.</p>
            </ContentBlock>
        </ContentPage>
    );
}
