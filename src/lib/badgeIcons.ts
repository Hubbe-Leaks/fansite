import type { LikeStyle, NickColor } from "@/types";

/** Ícones em pixel art (WebP 96×96, fundo transparente) em public/badges/. */
const ICON_DIR = "/badges";

/** Ícone de cada insígnia, pelo id do banco (ex.: "first_word"). */
const BADGE_ICON_FILES: Record<string, string> = {
    newcomer: "envelope",
    first_word: "speech-bubble",
    reporter: "microphone-alt",
    nervous_finger: "pointer-click",
    scoop: "magnifier-alert",
    gossip: "megaphone",
    popular: "trending-chart",
    correspondent: "newspaper-leaks",
    hotel_heart: "heart-hotel",
    always_here: "calendar-30-alt",
    sharp_tongue: "translate-alt",
    veteran: "medal",
    founder: "crown-gem",
    verified: "rosette-star",
};

/** Ícones das recompensas de cor do nick. */
const NICK_REWARD_ICON_FILES: Partial<Record<NickColor, string>> = {
    custom: "nick-card-solid",
    glow: "nick-card-glow",
    gradient: "nick-card-gradient",
};

/** Ícones dos estilos de curtida. */
const LIKE_STYLE_ICON_FILES: Partial<Record<LikeStyle, string>> = {
    blue_heart: "heart-blue",
    leak_magnifier: "magnifier",
    animated: "confetti",
    founder: "star",
};

function iconUrl(file: string | undefined): string | null {
    return file ? `${ICON_DIR}/${file}.webp` : null;
}

/** Aceita o id do Supabase ("first_word") e o do modo de exemplo ("b-first-word"). */
export function badgeIconUrl(badgeId: string): string | null {
    const key = badgeId.replace(/^b-/, "").replace(/-/g, "_");
    return iconUrl(BADGE_ICON_FILES[key]);
}

export function nickRewardIconUrl(color: NickColor): string | null {
    return iconUrl(NICK_REWARD_ICON_FILES[color]);
}

/** Ícone da recompensa suprema (tema do perfil): pincel em pixel art. */
export function profileThemeIconUrl(): string {
    return `${ICON_DIR}/paint-brush.webp`;
}

export function likeStyleIconUrl(style: LikeStyle): string | null {
    return iconUrl(LIKE_STYLE_ICON_FILES[style]);
}
