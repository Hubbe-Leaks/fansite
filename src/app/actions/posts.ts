"use server";

// Publicação COM PERFIL (MOCK). Usa a sessão do usuário — ao contrário da anônima,
// que vai para /api/anonymous-posts sem cookies. Veja docs/backend.md, passo 6.
import { CATEGORIES, MAX_IMAGES_PER_POST } from "@/lib/constants";
import { services } from "@/lib/services";
import type { PostCategory, SubmitResult } from "@/types";

export async function submitProfilePost(formData: FormData): Promise<SubmitResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Sua sessão expirou. Entre de novo para publicar com seu perfil." };
    }

    const body = String(formData.get("body") ?? "").trim();
    const category = String(formData.get("category") ?? "") as PostCategory;
    const images = formData.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);

    if (!body) {
        return { ok: false, error: "Escreva o texto da publicação." };
    }
    if (!CATEGORIES.includes(category)) {
        return { ok: false, error: "Escolha uma categoria." };
    }
    if (images.length > MAX_IMAGES_PER_POST) {
        return { ok: false, error: `Envie no máximo ${MAX_IMAGES_PER_POST} imagens.` };
    }

    // TODO(supabase): sanitizar imagens com sharp, gravar em `posts` com author_id = viewer.id e status = 'new'.
    return { ok: true };
}
