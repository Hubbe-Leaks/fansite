import type { Metadata } from "next";
import { ContentBlock, ContentPage } from "@/components/ContentPage/ContentPage";

export const metadata: Metadata = {
    title: "Regras da comunidade",
    description:
        "Regras da comunidade Leaks: o que pode e o que não pode publicar sobre o Hubbe Hotel, como funcionam as denúncias e a escada de punições.",
    alternates: { canonical: "/rules" },
};

export default function RulesPage() {
    return (
        <ContentPage title="Regras da comunidade" intro="Pode zoar a situação, nunca a pessoa. Toda publicação passa pela equipe antes de ir ao ar.">
            <ContentBlock title="O que não é permitido">
                <ol className="content-page__list content-page__list--ordered">
                    <li>Expor dados pessoais de qualquer jogador (nome real, rede social, foto, endereço).</li>
                    <li>Ataque pessoal, discurso de ódio, assédio e xingamentos.</li>
                    <li>Golpe, venda de conta ou de itens por dinheiro real.</li>
                    <li>Prints com conversa privada, a não ser com nomes desfocados e quando o assunto for de interesse da comunidade.</li>
                    <li>Acusações graves sem prova contra um jogador identificado (ex.: “hacker”, “golpista”).</li>
                    <li>Passo a passo para explorar bugs. Relatar o bug pode; ensinar a explorar, não.</li>
                    <li>Conteúdo adulto, links suspeitos e conteúdo de terceiros protegido por direitos autorais.</li>
                </ol>
            </ContentBlock>

            <ContentBlock title="Escada de punições">
                <p className="content-page__text">As punições são transparentes: você sempre sabe o motivo e em que degrau está.</p>
                <ol className="content-page__list content-page__list--ordered">
                    <li>Aviso.</li>
                    <li>Advertência 1.</li>
                    <li>Advertência 2.</li>
                    <li>Suspensão: sem comentar nem curtir por alguns dias, com um ícone diferente no perfil.</li>
                    <li>Se, depois de voltar, acumular 2 advertências de novo: banimento.</li>
                </ol>
            </ContentBlock>

            <ContentBlock title="Denúncias">
                <p className="content-page__text">
                    Viu um comentário fora das regras? Use o botão Denunciar. Com três denúncias, o comentário fica escondido até a equipe
                    revisar. Quem denunciou nunca aparece para o denunciado.
                </p>
            </ContentBlock>

            <ContentBlock title="Insígnias e recompensas">
                <p className="content-page__text">
                    Nada é pago e nada é aleatório. Curtir e descurtir o mesmo post conta uma vez; comentários com menos de 10 caracteres,
                    repetidos ou removidos não contam; contas com menos de 24 horas não acumulam progresso. Banimento por farm retira as
                    insígnias ganhas com ele.
                </p>
            </ContentBlock>
        </ContentPage>
    );
}
