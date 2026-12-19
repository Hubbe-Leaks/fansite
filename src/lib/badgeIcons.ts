import type { LikeStyle, NickColor } from "@/types";

const ICON_DIR = "/badges";

/** Coração vermelho (emblema do Habbo) da curtida normal, no botão e no seletor de curtidas. */
export const LIKE_HEART_URL = `${ICON_DIR}/habbo/fi200.webp`;

/** Emblemas do Habbo escolhidos pelo motivo de cada insígnia (código do emblema no nome do arquivo). */
const BADGE_ICON_FILES: Record<string, string> = {
    newcomer: "habbo/pt155",
    first_word: "habbo/br684",
    reporter: "habbo/pt342",
    nervous_finger: "habbo/br071",
    scoop: "habbo/bra18",
    gossip: "habbo/br075",
    popular: "habbo/br573",
    correspondent: "habbo/pt578",
    hotel_heart: "habbo/pt433",
    always_here: "habbo/it353",
    sharp_tongue: "habbo/br333",
    veteran: "habbo/fi617",
    founder: "habbo/pt782",
    verified: "habbo/br318",
};

const NICK_REWARD_ICON_FILES: Partial<Record<NickColor, string>> = {
    custom: "habbo/it492",
    glow: "habbo/br623",
    gradient: "habbo/br321",
};

const LIKE_STYLE_ICON_FILES: Partial<Record<LikeStyle, string>> = {
    blue_heart: "heart-blue",
    leak_magnifier: "habbo/fi116",
    animated: "habbo/it478",
    founder: "habbo/br339",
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

/** Ícone da recompensa suprema (tema do perfil): emblema do pincel com traço colorido. */
export function profileThemeIconUrl(): string {
    return `${ICON_DIR}/habbo/it846.webp`;
}

export function likeStyleIconUrl(style: LikeStyle): string | null {
    return iconUrl(LIKE_STYLE_ICON_FILES[style]);
}
