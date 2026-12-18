import type { IconName } from "@/components/Icon/Icon";
import type { Post } from "@/types";

export type FeedSort = "recent" | "trending" | "pinned";
export type FeedAuthor = "team" | "anonymous";

export const FEED_SORTS: { id: FeedSort; label: string; icon: IconName }[] = [
    { id: "recent", label: "Recentes", icon: "clock" },
    { id: "trending", label: "Em alta", icon: "flame" },
    { id: "pinned", label: "Destaques", icon: "pin" },
];

export const FEED_AUTHORS: { id: FeedAuthor; label: string; icon: IconName }[] = [
    { id: "team", label: "Apenas Equipe", icon: "shield" },
    { id: "anonymous", label: "Anônimos", icon: "mask" },
];

/** Ícones de linha das categorias no filtro do feed (estilo minimalista). */
export const CATEGORY_LINE_ICONS: Record<string, IconName> = {
    all: "grid",
    event: "trophy",
    controversy: "comment",
    bug: "bug",
    rare: "sofa",
    featured_room: "door",
    polls: "poll",
    other: "tag",
};

/** Lê ?sort= da URL; valor desconhecido vira "recent". */
export function parseFeedSort(value: string | undefined): FeedSort {
    return FEED_SORTS.some((sort) => sort.id === value) ? (value as FeedSort) : "recent";
}

/** Lê ?author=team,anonymous da URL; valores desconhecidos são ignorados e lista vazia significa "Todos". */
export function parseFeedAuthors(value: string | undefined): FeedAuthor[] {
    const chosen = (value ?? "").split(",");
    return FEED_AUTHORS.map((author) => author.id).filter((id) => chosen.includes(id));
}

/** Janela do "Em alta": publicações dos últimos 7 dias entram primeiro na disputa. */
export const TRENDING_WINDOW_DAYS = 7;

/** Mínimo de publicações na janela; abaixo disso, completa com as mais recentes de antes para a lista não ficar vazia. */
export const TRENDING_MIN_POSTS = 15;

const HOUR = 60 * 60 * 1000;

/**
 * Pontuação do "Em alta", com queda pelo tempo (estilo Reddit/Hacker News):
 * (curtidas + 2 × comentários + 2 × reposts) ÷ (horas desde a publicação + 2)^1,5.
 * Comentar e repostar mostram mais interesse que curtir; o engajamento recente vale mais que o antigo.
 */
export function trendingScore(post: Post, now = Date.now()): number {
    const engagement = post.likeCount + 2 * post.commentCount + 2 * post.repostCount;
    const hours = Math.max(0, (now - new Date(post.publishedAt).getTime()) / HOUR);
    return engagement / Math.pow(hours + 2, 1.5);
}

/** Filtra por autor (Equipe e/ou Anônimos). Anônimo = post sem autor; conta excluída não conta como anônima. */
export function matchesFeedAuthors(post: Post, authors: FeedAuthor[]): boolean {
    if (authors.length === 0) {
        return true;
    }
    const isTeam = post.author?.role === "editor" || post.author?.role === "admin";
    const isAnonymous = post.author === null;
    return (authors.includes("team") && isTeam) || (authors.includes("anonymous") && isAnonymous);
}

/**
 * Monta o resultado do feed conforme a ordenação. "Recentes" mantém os fixados no topo;
 * "Em alta" ordena pela pontuação com queda pelo tempo (empate: o mais recente primeiro); "Destaques" mostra só os fixados.
 */
export function arrangeFeed(posts: Post[], sort: FeedSort, now = Date.now()): { pinned: Post[]; posts: Post[] } {
    if (sort === "pinned") {
        return { pinned: [], posts: posts.filter((post) => post.isPinned) };
    }
    if (sort === "trending") {
        return { pinned: [], posts: [...posts].sort((a, b) => trendingScore(b, now) - trendingScore(a, now)) };
    }
    return { pinned: posts.filter((post) => post.isPinned), posts: posts.filter((post) => !post.isPinned) };
}
