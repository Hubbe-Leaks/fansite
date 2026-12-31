import type { BadgeTier, CalendarDateType, LikeStyle, PostCategory, RejectionReason, SanctionReason, SanctionType } from "@/types";

export const SITE_NAME = "Leaks";
export const SITE_DESCRIPTION =
    "Notícias do Habbug feitas pela comunidade: raros, eventos, polêmicas e leaks antes de todo mundo. Publique com perfil ou anônimo.";
export const OFFICIAL_ACCOUNT = "Leaks";
/** E-mail oficial da equipe: contato, pedidos de privacidade (LGPD) e revisão de punições. */
export const CONTACT_EMAIL = "leaksfs@gmail.com";

export const FANSITE_DISCLAIMER = "Leaks é o fansite oficial do Hotel Habbug, feito pela comunidade.";
/** Endereço do site do Hotel Habbug para o link do rodapé; vazio = o nome aparece sem link até a URL ser definida. */
export const HABBUG_URL = "";
export const SITE_TAGLINE = "O que rola no Habbug, antes de todo mundo.";

export const SOCIAL_LINKS: { network: "discord" | "instagram" | "tiktok"; label: string; href: string }[] = [
    { network: "discord", label: "Discord", href: "" },
    { network: "instagram", label: "Instagram", href: "" },
    { network: "tiktok", label: "TikTok", href: "" },
];

export const NICK_REWARDS = {
    solid: { label: "Cor do nick livre", requirement: "conquiste 2 insígnias Bronze" },
    glow: { label: "Nick brilhante", requirement: "conquiste 2 insígnias Prata ou Ouro" },
    gradient: { label: "Nick gradiente", requirement: "conquiste 1 insígnia Ouro e mais 2 Prata ou Ouro" },
} as const;

export const PROFILE_BACKGROUND_REWARD = {
    label: "Fundo do perfil",
    requirement: "complete a coleção: conquiste todas as insígnias Bronze, Prata e Ouro (as raras e Verificado não contam)",
} as const;

export const LIKE_STYLE_OPTIONS: { value: LikeStyle; label: string; unlock: string; minBadges: number | null }[] = [
    { value: "default", label: "Padrão", unlock: "Padrão", minBadges: 0 },
    { value: "blue_heart", label: "Coração azul", unlock: "Insígnia Dedo nervoso", minBadges: 4 },
    { value: "leak_magnifier", label: "Lupa LEAK", unlock: "Insígnia Furo de reportagem", minBadges: null },
    { value: "animated", label: "Confete", unlock: "Insígnia Coração do hotel", minBadges: 6 },
];

export function isLikeStyleUnlocked(style: LikeStyle, badgeCount: number): boolean {
    const option = LIKE_STYLE_OPTIONS.find((item) => item.value === style);
    return option !== undefined && option.minBadges !== null && badgeCount >= option.minBadges;
}

export const SUPER_LIKES_ENABLED = false;

export const SUPER_LIKES_PER_DAY = 3;

export const SUPER_LIKE_LOOKS: Record<Exclude<LikeStyle, "default">, { label: string; icon: "heart" | "search" | "sparkle" | "star"; particle: "heart" | "sparkle" | "star" | "confetti" }> = {
    blue_heart: { label: "Coração azul", icon: "heart", particle: "heart" },
    leak_magnifier: { label: "Lupa LEAK", icon: "search", particle: "sparkle" },
    animated: { label: "Confete", icon: "sparkle", particle: "confetti" },
    founder: { label: "Fundador", icon: "star", particle: "star" },
};

export const PROFILE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_PROFILE_IMAGE_SIZE_MB = 5;

export const MAX_IMAGES_PER_POST = 5;
export const MAX_IMAGE_SIZE_MB = 5;
export const MIN_COMMENT_LENGTH = 10;

export const CATEGORY_LABELS: Record<PostCategory, string> = {
    event: "Evento",
    controversy: "Polêmica",
    bug: "Bug",
    rare: "Mobi ou raro",
    featured_room: "Quarto destaque",
    other: "Outro",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as PostCategory[];

export const REJECTION_REASON_LABELS: Record<RejectionReason, string> = {
    personal_data: "Dados pessoais expostos",
    offense: "Ofensa ou assédio",
    spam: "Spam",
    off_topic: "Fora do tema",
    illegible_image: "Imagem ilegível",
};

export const REJECTION_REASON_DETAILS: Record<RejectionReason, { explanation: string; howToFix: string[] }> = {
    personal_data: {
        explanation:
            "A publicação mostrava dados que identificam alguém: nome real, foto pessoal, endereço, telefone, e-mail, " +
            "redes sociais ou conversas privadas sem o nome escondido.",
        howToFix: [
            "Cubra nomes, nicks e rostos nos prints antes de enviar.",
            "Não publique contatos, endereços nem conversas privadas de outras pessoas.",
            "Conte a novidade sem apontar quem é a pessoa envolvida.",
        ],
    },
    offense: {
        explanation: "O texto ou a imagem tinha xingamento, preconceito, ameaça ou ataque a alguém.",
        howToFix: [
            "Conte o que aconteceu sem atacar ninguém.",
            "Tire palavrões, apelidos ofensivos e indiretas.",
            "Críticas são bem-vindas quando falam do fato, não da pessoa.",
        ],
    },
    spam: {
        explanation: "A publicação parecia propaganda, corrente, link suspeito ou a mesma mensagem enviada várias vezes.",
        howToFix: [
            "Envie cada novidade uma vez só.",
            "Não divulgue vendas, sorteios externos ou links desconhecidos.",
            "Se for uma correção, use “Publicar atualização” na publicação original.",
        ],
    },
    off_topic: {
        explanation: "O assunto não era sobre o hotel: eventos, raros, polêmicas, bugs ou quartos.",
        howToFix: [
            "Publique só o que acontece no hotel.",
            "Escolha a categoria que combina com o assunto.",
            "Outros assuntos podem ir para as redes da comunidade.",
        ],
    },
    illegible_image: {
        explanation: "A imagem estava cortada, escura, borrada ou pequena demais para entender o que ela mostra.",
        howToFix: [
            "Tire o print da tela inteira ou da parte importante, sem cortar o essencial.",
            "Evite fotos da tela tiradas com o celular.",
            "Se precisar, envie mais de uma imagem (até 5).",
        ],
    },
};

export const BADGE_TIER_LABELS: Record<BadgeTier, string> = {
    bronze: "Bronze",
    silver: "Prata",
    gold: "Ouro",
    rare: "Rara",
};

export const CALENDAR_TYPE_LABELS: Record<CalendarDateType, string> = {
    rare: "Lançamento de raro",
    launch: "Lançamento",
    event: "Evento",
    meeting: "Reunião",
};

export const SANCTION_TYPE_LABELS: Record<SanctionType, string> = {
    notice: "Aviso",
    warning: "Advertência",
    suspension: "Suspensão",
    ban: "Banimento",
};

export const SANCTION_REASON_LABELS: Record<SanctionReason, string> = {
    personal_data: "Expor dados pessoais",
    offense: "Ofensa, ódio ou assédio",
    scam: "Golpe ou venda por dinheiro real",
    spam: "Spam ou flood",
    inappropriate: "Conteúdo adulto ou impróprio",
    exploit: "Ensinar a explorar bug",
    farm: "Farm de insígnias",
    other: "Outro",
};
