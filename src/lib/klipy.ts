import "server-only";
import { createHash } from "node:crypto";
import type { GifResult } from "@/types";

const API_BASE = "https://api.klipy.com/api/v1";
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_LIMIT = 200;
const PER_PAGE = 24;
const MEDIA_HOST = /^https:\/\/static[0-9]?\.klipy\.com\//;

interface KlipyMedia {
    url?: string;
    width?: number;
    height?: number;
}

interface KlipyItem {
    slug?: string;
    title?: string;
    file?: Record<string, Record<string, KlipyMedia | undefined> | undefined>;
}

const cache = new Map<string, { at: number; items: GifResult[] }>();

/** Chave da API do KLIPY, só no servidor; sem ela o recurso de GIF fica desligado. */
function apiKey(): string | null {
    return process.env.KLIPY_API_KEY?.trim() || null;
}

/** Diz se a busca de GIF está configurada neste ambiente. */
export function isGifSearchEnabled(): boolean {
    return apiKey() !== null;
}

/** Identificador estável e anônimo da pessoa para o KLIPY (hash do id da conta; nenhum dado pessoal sai daqui). */
export function klipyCustomerId(userId: string): string {
    return createHash("sha256").update(`leaks-gif:${userId}`).digest("hex").slice(0, 32);
}

/** Converte um item do KLIPY no formato do Leaks: miniatura leve, GIF para exibir e imagem parada para pausar. */
function toGif(item: KlipyItem): GifResult | null {
    const file = item.file;
    const preview = file?.xs?.webp ?? file?.sm?.webp;
    const media = file?.sm?.webp ?? file?.md?.webp ?? file?.sm?.gif;
    const still = file?.sm?.jpg ?? file?.md?.jpg ?? file?.xs?.jpg;
    if (!item.slug || !preview?.url || !media?.url || !still?.url || !media.width || !media.height || !preview.width || !preview.height) {
        return null;
    }
    if (![preview.url, media.url, still.url].every((url) => MEDIA_HOST.test(url))) {
        return null;
    }
    return {
        slug: item.slug,
        title: (item.title ?? "").slice(0, 200),
        preview: { url: preview.url, width: preview.width, height: preview.height },
        media: { url: media.url, width: media.width, height: media.height },
        stillUrl: still.url,
    };
}

/**
 * Busca GIFs no KLIPY (ou os populares, sem termo), com filtro de conteúdo alto e cache de 10 minutos
 * por termo para respeitar o limite da chave.
 */
export async function findGifs(query: string, customerId: string): Promise<GifResult[]> {
    const key = apiKey();
    if (!key) {
        throw new Error("A busca de GIF não está configurada.");
    }
    const term = query.trim().slice(0, 50);
    const cacheKey = term.toLowerCase();
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
        return cached.items;
    }

    const params = new URLSearchParams({
        page: "1",
        per_page: String(PER_PAGE),
        customer_id: customerId,
        locale: "br",
        content_filter: "high",
        format_filter: "webp,jpg,gif",
    });
    if (term) {
        params.set("q", term);
    }
    const endpoint = term ? "search" : "trending";
    const response = await fetch(`${API_BASE}/${encodeURIComponent(key)}/gifs/${endpoint}?${params.toString()}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
        throw new Error(response.status === 429 ? "Muitas buscas de GIF agora. Tente de novo em alguns minutos." : "Não foi possível buscar GIFs agora.");
    }
    const body = (await response.json()) as { result?: boolean; data?: { data?: KlipyItem[] } };
    const items = (body.data?.data ?? []).map(toGif).filter((gif): gif is GifResult => gif !== null);

    if (cache.size >= CACHE_LIMIT) {
        cache.delete(cache.keys().next().value as string);
    }
    cache.set(cacheKey, { at: Date.now(), items });
    return items;
}

/** Avisa o KLIPY que um GIF foi enviado (pedido da documentação para melhorar a busca). Falhas são ignoradas. */
export async function reportGifShare(slug: string, customerId: string, query: string): Promise<void> {
    const key = apiKey();
    if (!key) {
        return;
    }
    try {
        await fetch(`${API_BASE}/${encodeURIComponent(key)}/gifs/share/${encodeURIComponent(slug)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customer_id: customerId, q: query.slice(0, 50) }),
            cache: "no-store",
            signal: AbortSignal.timeout(4000),
        });
    } catch {
        // Só estatística do KLIPY: não atrapalha o comentário.
    }
}
