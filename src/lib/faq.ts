import type { IconName } from "@/components/Icon/Icon";
import { CATEGORIES, CATEGORY_LABELS, MAX_IMAGES_PER_POST, MAX_IMAGE_SIZE_MB, NICK_REWARDS, CONTACT_EMAIL } from "@/lib/constants";

export type FaqTopic = "start" | "posting" | "anonymity" | "rules" | "reports" | "badges" | "account";

export const FAQ_TOPICS: { id: FaqTopic; label: string; description: string; icon: IconName }[] = [
    { id: "start", label: "Primeiros passos", description: "Como o Leaks funciona", icon: "rocket" },
    { id: "posting", label: "Publicações", description: "Publicar e acompanhar", icon: "edit" },
    { id: "anonymity", label: "Anonimato", description: "Como protegemos você", icon: "mask" },
    { id: "rules", label: "Regras", description: "O que pode e o que não pode", icon: "info" },
    { id: "reports", label: "Denúncias", description: "Como denunciar conteúdo", icon: "flag" },
    { id: "badges", label: "Insígnias", description: "Como ganhar e exibir", icon: "star" },
    { id: "account", label: "Conta e privacidade", description: "Senha, dados e conta", icon: "lock" },
];

export function isFaqTopic(value: string | undefined): value is FaqTopic {
    return FAQ_TOPICS.some((topic) => topic.id === value);
}

export type FaqBlock = string | { list: string[]; ordered?: boolean } | { highlight: string };

export interface FaqItem {
    id: string;
    topic: FaqTopic;
    question: string;
    answer: FaqBlock[];
}

export const FAQ_ITEMS: FaqItem[] = [
    {
        id: "what-is-leaks",
        topic: "start",
        question: "O que é o Leaks?",
        answer: [
            "O Leaks é o fansite oficial do Hotel Habbug. A comunidade publica as novidades (raros, eventos, polêmicas, bugs e quartos) e a equipe revisa tudo antes de ir ao ar.",
        ],
    },
    {
        id: "need-account",
        topic: "start",
        question: "Preciso de conta para usar?",
        answer: [
            "Para ler o feed, não. A conta serve para comentar, curtir, ganhar insígnias e publicar com o seu perfil. Publicar como anônimo também não exige conta.",
        ],
    },
    {
        id: "create-account",
        topic: "start",
        question: "Como crio minha conta?",
        answer: [
            "Em [Criar conta](/signup): escolha um apelido, informe e-mail e senha e aceite as regras. A conta fica pronta na hora, sem confirmação por e-mail.",
            "É preciso ter **18 anos ou mais** para criar conta.",
        ],
    },
    {
        id: "is-it-paid",
        topic: "start",
        question: "O Leaks é pago?",
        answer: ["Não. Nada é pago e nada é aleatório: insígnias, cores de nick e curtidas personalizadas são desbloqueadas participando."],
    },

    {
        id: "how-to-post",
        topic: "posting",
        question: "Como publico uma novidade?",
        answer: [
            `No [feed](/), use o card de publicação: escreva o texto, escolha a categoria, adicione até ${MAX_IMAGES_PER_POST} imagens (de até ${MAX_IMAGE_SIZE_MB} MB cada) e escolha se quer aparecer com o seu perfil ou como anônimo. Antes de enviar, você vê a prévia de como vai ficar.`,
        ],
    },
    {
        id: "categories",
        topic: "posting",
        question: "Quais categorias existem?",
        answer: [{ list: CATEGORIES.map((category) => CATEGORY_LABELS[category]) }, "Escolha a que mais combina com o assunto: isso ajuda a comunidade a filtrar o feed."],
    },
    {
        id: "approval",
        topic: "posting",
        question: "Por que minha publicação não apareceu na hora?",
        answer: [
            "Toda publicação passa pela equipe antes de aparecer no feed. Com perfil, acompanhe o status em **Em análise**, no seu perfil (só você vê), e receba um aviso no sino quando ela for aprovada ou reprovada. Anônima: use o código de acompanhamento.",
            "Publicações não aprovadas são apagadas após 30 dias.",
        ],
    },
    {
        id: "track-code",
        topic: "posting",
        question: "Como acompanho uma publicação anônima?",
        answer: [
            "Ao publicar como anônimo, você recebe um código (ex.: **HL-7Q2K-M9XD**). Digite o código em [Acompanhar publicação](/track) para saber se ela foi aprovada.",
            { highlight: "**Guarde o código assim que ele aparecer: não dá para recuperar.** Ele aparece uma única vez e não fica salvo em lugar nenhum." },
        ],
    },
    {
        id: "lost-code",
        topic: "posting",
        question: "Perdi meu código. E agora?",
        answer: [
            "Como não sabemos quem enviou, **não dá para recuperar o código**. Se a publicação foi aprovada, ela aparece normalmente no feed.",
        ],
    },

    {
        id: "who-knows",
        topic: "anonymity",
        question: "Os admins sabem quem publicou como anônimo?",
        answer: ["Não. Nenhuma publicação anônima pode ser ligada a uma conta, nem pelos admins: o dado simplesmente não existe."],
    },
    {
        id: "how-anonymity-works",
        topic: "anonymity",
        question: "Como garantimos o anonimato?",
        answer: [
            "Este é o caminho de uma publicação anônima:",
            {
                ordered: true,
                list: [
                    "Ela é enviada sem os cookies de login, para uma rota separada: o servidor não sabe se havia alguém logado.",
                    "É gravada com o autor vazio e sem IP.",
                    "As imagens são recriadas sem metadados (EXIF) e com nome aleatório.",
                    "O horário de envio é guardado só com a hora cheia e, no feed, aparece o horário da aprovação, para dificultar ligar o post a quem estava online.",
                    "O código de acompanhamento não é guardado: o banco tem só uma assinatura dele, feita com uma chave secreta que fica fora do banco. Ninguém descobre o código olhando os dados.",
                    "O limite de envios usa um número aleatório do seu navegador, embaralhado e trocado todo dia. Ele não é gravado junto da publicação e é apagado no dia seguinte.",
                ],
            },
        ],
    },
    {
        id: "anonymous-changes",
        topic: "anonymity",
        question: "O que muda ao publicar como anônimo?",
        answer: [
            {
                list: [
                    "Publicações anônimas não rendem insígnia, ponto, notificação nem histórico na conta.",
                    "Para acompanhar, você usa o código de acompanhamento em [Acompanhar publicação](/track).",
                    "A equipe não pode trocar o modo: uma publicação anônima nunca vira pública com nome.",
                ],
            },
        ],
    },
    {
        id: "nick-in-image",
        topic: "anonymity",
        question: "Meu nick pode aparecer mesmo publicando como anônimo?",
        answer: [{ highlight: "Sim, se ele estiver dentro da imagem. O anonimato do site não esconde o que está dentro do print: confira antes de enviar." }],
    },
    {
        id: "anonymity-abuse",
        topic: "anonymity",
        question: "E quem abusa do anonimato?",
        answer: [
            "Como o anônimo não tem dono, não dá para banir quem abusa dele. A proteção é a fila de aprovação e um limite de envios por dispositivo que não guarda o IP.",
        ],
    },

    {
        id: "golden-rule",
        topic: "rules",
        question: "Qual é a regra de ouro?",
        answer: ["**Pode zoar a situação, nunca a pessoa.** Toda publicação passa pela equipe antes de ir ao ar."],
    },
    {
        id: "not-allowed",
        topic: "rules",
        question: "O que não é permitido publicar?",
        answer: [
            {
                ordered: true,
                list: [
                    "Expor dados pessoais de qualquer jogador (nome real, rede social, foto, endereço).",
                    "Ataque pessoal, discurso de ódio, assédio e xingamentos.",
                    "Golpe, venda de conta ou de itens por dinheiro real.",
                    "Prints com conversa privada, a não ser com nomes desfocados e quando o assunto for de interesse da comunidade.",
                    "Acusações graves sem prova contra um jogador identificado (ex.: “hacker”, “golpista”).",
                    "Passo a passo para explorar bugs. Relatar o bug pode; ensinar a explorar, não.",
                    "Conteúdo adulto, links suspeitos e conteúdo de terceiros protegido por direitos autorais.",
                ],
            },
        ],
    },
    {
        id: "punishments",
        topic: "rules",
        question: "Como funcionam as punições?",
        answer: [
            "As punições são transparentes: você sempre recebe um aviso com o motivo e, se for suspensão, até quando ela vale. A escada é:",
            {
                ordered: true,
                list: [
                    "**Aviso:** só uma orientação. Não muda nada na conta e não conta para a escada.",
                    "**Advertência:** não muda nada na hora, mas conta por 90 dias.",
                    "**Suspensão de 3 dias:** com 2 advertências valendo. Você pode ler, mas não comenta, curte, reposta, vota nem publica com seu perfil.",
                    "**Suspensão de 7 dias:** se já foi suspenso no último ano.",
                    "**Banimento:** depois de 2 suspensões no mesmo ano. A conta sai do site.",
                ],
            },
            "Casos graves podem pular etapas: expor dados pessoais, golpe, discurso de ódio ou assédio e conteúdo adulto podem levar direto a suspensão ou banimento. Banimento por farm também retira as insígnias.",
            `Achou que foi um engano? Escreva para [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL}). Um admin pode revisar e desfazer a punição.`,
        ],
    },

    {
        id: "how-to-report",
        topic: "reports",
        question: "Como denuncio uma publicação ou um comentário?",
        answer: [
            "Entre na sua conta e toque nos **três pontinhos (⋯)** ao lado da publicação ou do comentário, depois em **Denunciar**. A equipe revisa cada denúncia.",
            "Com três denúncias, o comentário fica escondido até a equipe revisar.",
        ],
    },
    {
        id: "reporter-privacy",
        topic: "reports",
        question: "A pessoa denunciada sabe quem denunciou?",
        answer: ["Não. Quem denunciou nunca aparece para o denunciado."],
    },

    {
        id: "earn-badges",
        topic: "badges",
        question: "Como ganho insígnias e recompensas?",
        answer: [
            "Participando: comentando, curtindo e publicando com o seu perfil. As insígnias liberam recompensas para o seu nick:",
            {
                list: Object.values(NICK_REWARDS).map((reward) => `**${reward.label}:** ${reward.requirement}.`),
            },
        ],
    },
    {
        id: "badges-not-counted",
        topic: "badges",
        question: "O que não conta para as insígnias?",
        answer: [
            "Curtir e descurtir o mesmo post conta uma vez; comentários com menos de 10 caracteres, repetidos ou removidos não contam; contas com menos de 24 horas não acumulam progresso.",
            "Banimento por farm retira as insígnias ganhas com ele.",
        ],
    },

    {
        id: "change-nickname",
        topic: "account",
        question: "Posso trocar meu apelido?",
        answer: ["Sim, uma vez, em [Configurações](/settings). Trocas extras vêm com insígnias Prata ou Ouro."],
    },
    {
        id: "hotel-account",
        topic: "account",
        question: "Posso vincular minha conta do hotel?",
        answer: [
            "**Em breve.** O vínculo vai comprovar que o nick é seu e trazer a insígnia Verificado para o perfil. Ele não afeta publicações anônimas.",
        ],
    },
    {
        id: "stored-data",
        topic: "account",
        question: "O que vocês guardam sobre mim?",
        answer: [
            "E-mail, apelido e senha (a senha só como hash, nunca em texto), suas publicações com perfil, curtidas e comentários. De publicações anônimas não guardamos autor, IP nem sessão.",
            "Os detalhes estão na [Política de Privacidade](/privacy).",
        ],
    },
    {
        id: "delete-account",
        topic: "account",
        question: "Como baixo meus dados ou excluo minha conta?",
        answer: [
            "Em [Configurações](/settings) você pode baixar uma cópia dos seus dados e excluir sua conta (LGPD). Os dados são apagados em até 30 dias.",
            "Ao excluir, seus comentários e publicações com perfil ficam com o autor “Conta excluída”. Publicações anônimas não mudam, porque nunca estiveram ligadas à sua conta.",
        ],
    },
];

/** Minúsculas e sem acento, para "regras" achar "Regras" e "punicao" achar "punição". */
function normalize(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
}

/** Texto puro da resposta (sem a marcação), usado só pela busca. */
function plainText(item: FaqItem): string {
    const blocks = item.answer.map((block) => {
        if (typeof block === "string") {
            return block;
        }
        return "list" in block ? block.list.join(" ") : block.highlight;
    });
    return [item.question, ...blocks].join(" ").replace(/\*\*|\[|\]\([^)]*\)/g, "");
}

/** Filtra por tópico e por busca (todas as palavras precisam aparecer na pergunta ou na resposta). */
export function filterFaq(topic?: FaqTopic, search?: string): FaqItem[] {
    const terms = normalize(search ?? "")
        .split(/\s+/)
        .filter(Boolean);
    return FAQ_ITEMS.filter((item) => {
        if (topic && item.topic !== topic) {
            return false;
        }
        if (terms.length === 0) {
            return true;
        }
        const haystack = normalize(plainText(item));
        return terms.every((term) => haystack.includes(term));
    });
}
