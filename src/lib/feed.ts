import type { Post } from "@/types";

export type FeedSort = "recent" | "trending" | "pinned";
export type FeedAuthor = "team" | "anonymous";

export const FEED_SORTS: { id: FeedSort; label: string; image: string }[] = [
    { id: "recent", label: "Recentes", image: "/icons/feed/recent" },
    { id: "trending", label: "Em alta", image: "/icons/feed/trending" },
    { id: "pinned", label: "Destaques", image: "/icons/feed/pinned" },
];

export const FEED_AUTHORS: { id: FeedAuthor; label: string; image: string }[] = [
    { id: "team", label: "Apenas Equipe", image: "/icons/feed/author-team" },
    { id: "anonymous", label: "Anônimos", image: "/icons/feed/author-anonymous" },
];

/** Lê ?sort= da URL; valor desconhecido vira "recent". */
export function parseFeedSort(value: string | undefined): FeedSort {
    return FEED_SORTS.some((sort) => sort.id === value) ? (value as FeedSort) : "recent";
}

/** Lê ?author=team,anonymous da URL; valores desconhecidos são ignorados e lista vazia significa "Todos". */
export function parseFeedAuthors(value: string | undefined): FeedAuthor[] {
    const chosen = (value ?? "").split(",");
    return FEED_AUTHORS.map((author) => author.id).filter((id) => chosen.includes(id));
}

/** Engajamento usado no "Em alta": curtidas + comentários + reposts. */
function engagement(post: Post): number {
    return post.likeCount + post.commentCount + post.repostCount;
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
 * "Em alta" ordena tudo por engajamento (empate: o mais recente primeiro); "Destaques" mostra só os fixados.
 */
export function arrangeFeed(posts: Post[], sort: FeedSort): { pinned: Post[]; posts: Post[] } {
    if (sort === "pinned") {
        return { pinned: [], posts: posts.filter((post) => post.isPinned) };
    }
    if (sort === "trending") {
        return { pinned: [], posts: [...posts].sort((a, b) => engagement(b) - engagement(a)) };
    }
    return { pinned: posts.filter((post) => post.isPinned), posts: posts.filter((post) => !post.isPinned) };
}
