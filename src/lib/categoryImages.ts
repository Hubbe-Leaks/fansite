import type { PostCategory } from "@/types";

/** Ícones em pixel art das categorias (caminho sem o sufixo de tamanho; ver PixelIcon). Usados no filtro, no menu e nas etiquetas. */
export const CATEGORY_IMAGES: Record<PostCategory | "all", string> = {
    all: "/icons/feed/all",
    event: "/icons/feed/event",
    controversy: "/icons/feed/controversy",
    bug: "/icons/feed/bug",
    rare: "/icons/feed/rare",
    featured_room: "/icons/feed/featured-room",
    other: "/icons/feed/other",
};

export const PINNED_IMAGE = "/icons/feed/pinned";
