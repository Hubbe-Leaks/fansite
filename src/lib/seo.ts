// SEO: endereço público do site, URLs absolutas e textos de busca por categoria.
import type { PostCategory } from "@/types";

/**
 * Endereço público do site, sem barra no final.
 * Em produção, defina NEXT_PUBLIC_SITE_URL (ex.: https://leaks.com.br). Na Vercel, cai no domínio de produção.
 */
export function siteUrl(): string {
    const explicit = process.env.NEXT_PUBLIC_SITE_URL;
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const url = explicit ?? (vercel ? `https://${vercel}` : "http://localhost:3000");
    return url.replace(/\/+$/, "");
}

/**
 * Imagem padrão de compartilhamento (src/app/opengraph-image.jpg). Páginas que definem `openGraph` próprio substituem
 * a herdada, então usam esta como reserva quando não têm imagem (post sem foto, perfil sem avatar).
 */
export const DEFAULT_OG_IMAGE = {
    url: "/opengraph-image.jpg",
    width: 1200,
    height: 630,
    alt: "Logo do Leaks, o fansite de notícias do Hubbe Hotel",
};

export function absoluteUrl(path: string): string {
    return path.startsWith("http") ? path : `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Título (aba e h1) e descrição de cada categoria do feed, pensados para a busca do Google. */
export const CATEGORY_SEO: Record<PostCategory, { title: string; description: string }> = {
    event: {
        title: "Eventos do Hubbe Hotel",
        description: "Eventos, festas e gincanas do Hubbe Hotel contados pela comunidade: datas, prêmios e tudo o que rolou no hotel.",
    },
    controversy: {
        title: "Polêmicas do Hubbe Hotel",
        description: "As tretas e polêmicas do Hubbe Hotel, com prints e versões publicadas pela comunidade e revisadas pela equipe do Leaks.",
    },
    bug: {
        title: "Bugs do Hubbe Hotel",
        description: "Bugs e falhas encontrados no Hubbe Hotel: o que aconteceu, onde aparece e se já foi corrigido pela staff.",
    },
    rare: {
        title: "Mobis e raros do Hubbe Hotel",
        description: "Lançamentos de mobis e raros do Hubbe Hotel: quando chegam na loja, quanto custam e quantas unidades vão existir.",
    },
    featured_room: {
        title: "Quartos em destaque do Hubbe Hotel",
        description: "Os quartos mais bonitos e criativos do Hubbe Hotel, mostrados pela comunidade com fotos e o nome de quem construiu.",
    },
    other: {
        title: "Outras novidades do Hubbe Hotel",
        description: "Novidades, curiosidades e assuntos variados do Hubbe Hotel publicados pela comunidade do Leaks.",
    },
};
