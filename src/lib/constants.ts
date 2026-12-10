import type { BadgeTier, CalendarDateType, LikeStyle, PostCategory, RejectionReason } from "@/types";

export const SITE_NAME = "Leaks";
export const SITE_DESCRIPTION =
    "Notícias do hotel feitas pela comunidade: raros, eventos, polêmicas e leaks antes de todo mundo. Publique com perfil ou anônimo.";
/** Perfil oficial verificado que publica os posts LEAK. */
export const OFFICIAL_ACCOUNT = "Leaks";
export const FANSITE_DISCLAIMER = "Leaks é um fansite feito por fãs, sem ligação oficial com o hotel.";
export const SITE_TAGLINE = "O que rola no hotel, antes de todo mundo.";

/** Redes oficiais do Leaks. Ainda a definir no projeto: preencha o href para o ícone aparecer no rodapé. */
export const SOCIAL_LINKS: { network: "discord" | "instagram" | "tiktok"; label: string; href: string }[] = [
    { network: "discord", label: "Discord", href: "" },
    { network: "instagram", label: "Instagram", href: "" },
    { network: "tiktok", label: "TikTok", href: "" },
];

/** Recompensas de cor do nick. Nada é pago: tudo é desbloqueado participando. */
export const NICK_REWARDS = {
    solid: { label: "Cor do nick livre", requirement: "conquiste 3 insígnias Bronze" },
    glow: { label: "Nick brilhante", requirement: "conquiste 2 insígnias Prata ou Ouro" },
    gradient: { label: "Nick gradiente", requirement: "conquiste 2 insígnias Ouro" },
} as const;

/** Recompensa suprema: cor de fundo da página de perfil (decidido em 10/12/2026: coleção completa). */
export const PROFILE_BACKGROUND_REWARD = {
    label: "Fundo do perfil",
    requirement: "complete a coleção: conquiste todas as insígnias",
} as const;

/** Curtidas personalizadas e o que libera cada uma (o mock conta insígnias; o banco usa user_rewards). */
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

/** Super curtidas por dia (estilo Discord Nitro). Curtidas normais são livres. */
/**
 * Super curtidas desligadas por enquanto (poluíam o feed); voltam numa versão mais elaborada.
 * O banco e o código continuam prontos: basta trocar para `true`. Veja docs/em-aberto.md.
 */
export const SUPER_LIKES_ENABLED = false;

export const SUPER_LIKES_PER_DAY = 3;

/** Visual de cada super curtida: ícone da legenda, cor (classe) e partículas da explosão. */
export const SUPER_LIKE_LOOKS: Record<Exclude<LikeStyle, "default">, { label: string; icon: "heart" | "search" | "sparkle" | "star"; particle: "heart" | "sparkle" | "star" | "confetti" }> = {
    blue_heart: { label: "Coração azul", icon: "heart", particle: "heart" },
    leak_magnifier: { label: "Lupa LEAK", icon: "search", particle: "sparkle" },
    animated: { label: "Confete", icon: "sparkle", particle: "confetti" },
    founder: { label: "Fundador", icon: "star", particle: "star" },
};

/** Foto de perfil e banner: livres para todas as contas. */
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

/** Explicação de cada motivo de reprovação e o que fazer para publicar de novo. */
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
};

export const CALENDAR_TYPE_LABELS: Record<CalendarDateType, string> = {
    rare: "Lançamento de raro",
    launch: "Lançamento",
    event: "Evento",
    meeting: "Reunião",
};
