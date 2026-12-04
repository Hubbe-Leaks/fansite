import type { Metadata } from "next";
import Link from "next/link";
import { ContentBlock, ContentPage } from "@/components/ContentPage/ContentPage";

export const metadata: Metadata = {
    title: "Como garantimos o anonimato",
    description:
        "Como funcionam as publicações anônimas no Leaks: sem cookies de login, sem IP e sem metadados nas imagens. Nem os admins sabem quem publicou.",
    alternates: { canonical: "/anonymity" },
};

export default function AnonymityPage() {
    return (
        <ContentPage
            title="Como garantimos o anonimato"
            intro="Nenhuma publicação anônima pode ser ligada a uma conta — nem pelos admins. O dado simplesmente não existe."
        >
            <ContentBlock title="O caminho de uma publicação anônima">
                <ol className="content-page__list content-page__list--ordered">
                    <li>Ela é enviada sem os cookies de login, para uma rota separada: o servidor não sabe se havia alguém logado.</li>
                    <li>É gravada com o autor vazio e sem IP.</li>
                    <li>As imagens são recriadas sem metadados (EXIF) e com nome aleatório.</li>
                    <li>
                        O horário de envio é guardado só com a hora cheia e, no feed, aparece o horário da aprovação, para dificultar ligar o
                        post a quem estava online.
                    </li>
                    <li>
                        O código de acompanhamento não é guardado: o banco tem só uma assinatura dele, feita com uma chave secreta que fica
                        fora do banco. Ninguém descobre o código olhando os dados.
                    </li>
                    <li>
                        O limite de envios usa um número aleatório do seu navegador, embaralhado e trocado todo dia. Ele não é gravado junto
                        da publicação e é apagado no dia seguinte.
                    </li>
                </ol>
            </ContentBlock>

            <ContentBlock title="O que isso muda para você">
                <ul className="content-page__list">
                    <li>Publicações anônimas não rendem insígnia, ponto, notificação nem histórico na conta.</li>
                    <li>
                        Para acompanhar, você recebe um código (ex.: <strong>HL-7Q2K-M9XD</strong>) e consulta em{" "}
                        <Link href="/track">Acompanhar publicação</Link>.
                    </li>
                    <li>A equipe não pode trocar o modo: uma publicação anônima nunca vira pública com nome.</li>
                </ul>
                <p className="content-page__highlight">
                    Confira se o seu nick não aparece nas imagens. O anonimato do site não esconde o que está dentro do print.
                </p>
            </ContentBlock>

            <ContentBlock title="E quem abusa do anonimato?">
                <p className="content-page__text">
                    Como o anônimo não tem dono, não dá para banir quem abusa dele. A proteção é a fila de aprovação, o anti-spam e um
                    limite de envios por dispositivo que não guarda o IP.
                </p>
                <p className="content-page__text">
                    O anti-spam é o Cloudflare Turnstile: uma verificação rápida, sem desafio de imagens. Para funcionar, ele conversa
                    direto com a Cloudflare, que vê a sua conexão como qualquer site que você abre. O Leaks não envia o seu IP para
                    ela nem recebe o seu IP de volta.
                </p>
            </ContentBlock>
        </ContentPage>
    );
}
