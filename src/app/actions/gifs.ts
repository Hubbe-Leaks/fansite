"use server";

import { findGifs, isGifSearchEnabled, klipyCustomerId } from "@/lib/klipy";
import { services } from "@/lib/services";
import type { GifResult } from "@/types";

export interface GifSearchResult {
    ok: boolean;
    items?: GifResult[];
    error?: string;
}

/** Busca GIFs para o comentário (populares quando o termo está vazio). Só para quem está logado, para proteger a cota do KLIPY. */
export async function searchGifs(query: string): Promise<GifSearchResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para buscar GIFs." };
    }
    if (!isGifSearchEnabled()) {
        return { ok: false, error: "A busca de GIF ainda não está disponível." };
    }
    try {
        return { ok: true, items: await findGifs(String(query ?? ""), klipyCustomerId(viewer.id)) };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível buscar GIFs agora." };
    }
}
