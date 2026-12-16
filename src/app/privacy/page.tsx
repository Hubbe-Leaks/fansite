import type { Metadata } from "next";
import Link from "next/link";
import { ContentBlock, ContentPage } from "@/components/ContentPage/ContentPage";
import { CONTACT_EMAIL, FANSITE_DISCLAIMER } from "@/lib/constants";

export const metadata: Metadata = {
    title: "Política de Privacidade",
    description:
        "Política de Privacidade do Leaks: o que guardamos, para quê, com quem compartilhamos, por quanto tempo e como pedir cópia ou exclusão dos seus dados, conforme a LGPD.",
    alternates: { canonical: "/privacy" },
};

const UPDATED_AT = "15 de dezembro de 2026";

export default function PrivacyPage() {
    return (
        <ContentPage
            title="Política de Privacidade"
            intro={`Simples e direto: o que guardamos, por quê e como você controla seus dados. Última atualização: ${UPDATED_AT}.`}
        >
            <ContentBlock title="Quem somos">
                <p className="content-page__text">
                    {FANSITE_DISCLAIMER} O Leaks é o responsável (controlador, na LGPD) pelos dados tratados neste site. Seguimos a Lei Geral de
                    Proteção de Dados (Lei nº 13.709/2018).
                </p>
            </ContentBlock>

            <ContentBlock title="O que guardamos">
                <ul className="content-page__list">
                    <li>
                        <strong>Conta:</strong> e-mail, apelido, senha (só como hash, nunca em texto), data de criação, papel na equipe e a
                        confirmação de que você tem 18 anos ou mais.
                    </li>
                    <li>
                        <strong>Perfil:</strong> foto, banner, cor do nick, estilo de curtida, fundo do perfil, insígnias e recompensas.
                    </li>
                    <li>
                        <strong>O que você faz no site:</strong> publicações com perfil, comentários, curtidas, reposts, votos em enquetes e
                        denúncias que você envia.
                    </li>
                    <li>
                        <strong>Avisos:</strong> notificações da sua conta (publicação aprovada ou reprovada, punições).
                    </li>
                    <li>
                        <strong>Moderação:</strong> punições recebidas (tipo, motivo, duração e quem aplicou) e o registro das ações da
                        equipe.
                    </li>
                </ul>
            </ContentBlock>

            <ContentBlock title="O que nunca guardamos">
                <ul className="content-page__list">
                    <li>Autor, IP ou sessão de publicações anônimas. Do código de acompanhamento guardamos só um hash, que não revela o código.</li>
                    <li>
                        Para limitar publicações anônimas por aparelho, guardamos só um hash do identificador do aparelho, que é apagado no dia
                        seguinte.
                    </li>
                    <li>Metadados das imagens enviadas (as imagens são recriadas sem EXIF, sem localização e com nome aleatório).</li>
                    <li>Dados para publicidade. Não usamos rastreadores de anúncio nem ferramentas de análise de terceiros.</li>
                </ul>
                <p className="content-page__highlight">
                    Veja os detalhes em <Link href="/faq?topic=anonymity">Como garantimos o anonimato</Link>.
                </p>
            </ContentBlock>

            <ContentBlock title="Para que usamos">
                <ul className="content-page__list">
                    <li>Criar e manter sua conta e mostrar seu perfil e suas publicações (execução do serviço que você pediu).</li>
                    <li>Moderar o conteúdo, aplicar as regras da comunidade e evitar abuso e spam (legítimo interesse e segurança).</li>
                    <li>Enviar e-mails da conta, como redefinição de senha e confirmação de troca de e-mail.</li>
                    <li>Guardar suas preferências de tema e idioma.</li>
                </ul>
            </ContentBlock>

            <ContentBlock title="O que fica público">
                <p className="content-page__text">
                    Apelido, foto, banner, cor do nick, insígnias, publicações com perfil, comentários e reposts ficam visíveis para todos. Seu
                    e-mail, suas punições e suas denúncias nunca aparecem para outras pessoas (as punições só a equipe vê).
                </p>
            </ContentBlock>

            <ContentBlock title="Cookies">
                <ul className="content-page__list">
                    <li>
                        <strong>Sessão:</strong> mantém você conectado. Sem ele, não dá para entrar na conta.
                    </li>
                    <li>
                        <strong>Tema:</strong> lembra se você escolheu o modo claro ou escuro.
                    </li>
                    <li>
                        <strong>Idioma:</strong> só existe se você escolher Português (Portugal) ou English no cabeçalho.
                    </li>
                    <li>
                        <strong>Painel da equipe:</strong> só para a equipe, lembra quais ações do registro já foram vistas.
                    </li>
                </ul>
                <p className="content-page__text">Todos são necessários para o site funcionar ou lembrar uma escolha sua. Nenhum é de publicidade.</p>
            </ContentBlock>

            <ContentBlock title="Com quem compartilhamos">
                <p className="content-page__text">
                    Não vendemos nem compartilhamos seus dados para fins comerciais. Usamos apenas serviços que operam o site por nós:
                </p>
                <ul className="content-page__list">
                    <li>
                        <strong>Supabase:</strong> banco de dados, imagens e login, com servidores em São Paulo.
                    </li>
                    <li>
                        <strong>Vercel:</strong> hospedagem do site.
                    </li>
                    <li>
                        <strong>Brevo:</strong> envio dos e-mails da conta.
                    </li>
                    <li>
                        <strong>Google Tradutor:</strong> só se você escolher outro idioma no cabeçalho. Nesse caso, o texto da página é enviado
                        ao Google para ser traduzido. Em Português (Brasil), nada é enviado.
                    </li>
                </ul>
            </ContentBlock>

            <ContentBlock title="Por quanto tempo">
                <ul className="content-page__list">
                    <li>Publicações não aprovadas são apagadas após 30 dias.</li>
                    <li>Dados de contas excluídas são apagados em até 30 dias.</li>
                    <li>O limite diário de publicações anônimas é zerado e apagado todo dia.</li>
                    <li>
                        Punições ficam guardadas enquanto a conta existir, para a equipe aplicar as regras com justiça. Advertências deixam de
                        contar para a próxima punição depois de 90 dias.
                    </li>
                    <li>Avisos já lidos podem ser apagados por você a qualquer momento.</li>
                </ul>
            </ContentBlock>

            <ContentBlock title="Seus direitos (LGPD)">
                <p className="content-page__text">
                    Você pode confirmar quais dados temos, acessar e corrigir seus dados, pedir cópia (portabilidade), pedir exclusão e saber com
                    quem compartilhamos.
                </p>
                <ul className="content-page__list">
                    <li>
                        <strong>Corrigir:</strong> e-mail, apelido e senha em <Link href="/settings">Configurações</Link>; foto, banner e cores no
                        seu perfil.
                    </li>
                    <li>
                        <strong>Baixar uma cópia e excluir a conta:</strong> em <Link href="/settings">Configurações</Link>.
                    </li>
                </ul>
                <p className="content-page__text">
                    Ao excluir a conta, seus comentários e publicações com perfil ficam com o autor “Conta excluída”, sem link para perfil.
                    Publicações anônimas não mudam, porque nunca estiveram ligadas à sua conta.
                </p>
            </ContentBlock>

            <ContentBlock title="Segurança">
                <ul className="content-page__list">
                    <li>Senhas guardadas só como hash e conexão sempre criptografada (HTTPS).</li>
                    <li>Cada pessoa só acessa os próprios dados privados, e a equipe só o necessário para moderar.</li>
                    <li>Toda ação da equipe (aprovar, apagar, punir) fica registrada com autor e data.</li>
                </ul>
            </ContentBlock>

            <ContentBlock title="Idade mínima">
                <p className="content-page__text">É preciso ter 18 anos ou mais para criar conta. Ler o feed não exige conta.</p>
            </ContentBlock>

            <ContentBlock title="Contato">
                <p className="content-page__text">
                    Dúvidas, pedidos sobre seus dados (LGPD) ou revisão de punição: escreva para{" "}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Respondemos pelo mesmo e-mail.
                </p>
            </ContentBlock>

            <ContentBlock title="Mudanças nesta política">
                <p className="content-page__text">
                    Quando esta política mudar, atualizamos a data no topo da página. Mudanças importantes também aparecem como aviso no site.
                </p>
            </ContentBlock>
        </ContentPage>
    );
}
