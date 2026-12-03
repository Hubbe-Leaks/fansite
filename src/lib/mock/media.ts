import "server-only";
import { randomUUID } from "node:crypto";

// MOCK: guarda as fotos e banners enviados na memória do servidor (somem ao reiniciar).
// Com o Supabase, as imagens vão para o bucket `profile-media` (veja docs/backend.md).
const globalStore = globalThis as typeof globalThis & { __leaksMockMedia?: Map<string, Buffer> };
const store = (globalStore.__leaksMockMedia ??= new Map<string, Buffer>());

/** Guarda a imagem (já em WebP) e devolve a URL servida por /api/mock-media/[id]. */
export function saveMockMedia(image: Buffer): string {
    const id = randomUUID();
    store.set(id, image);
    return `/api/mock-media/${id}`;
}

export function getMockMedia(id: string): Buffer | undefined {
    return store.get(id);
}
