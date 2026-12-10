"use server";

// Publicação COM PERFIL. Usa a sessão do usuário — ao contrário da anônima,
// que vai para /api/anonymous-posts sem cookies. Entra como "nova" e só aparece depois da aprovação.
import { parsePollOptions } from "@/lib/poll";
import { CATEGORIES, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST } from "@/lib/constants";
import { toSafeWebp, type ProcessedImage } from "@/lib/images";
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

    if (body.length > 2000) {
        return { ok: false, error: "Use no máximo 2.000 caracteres." };
    }

    if (images.some((image) => image.size > MAX_IMAGE_SIZE_MB * 1024 * 1024)) {
        return { ok: false, error: `Cada imagem pode ter no máximo ${MAX_IMAGE_SIZE_MB} MB.` };
    }

    // Recria cada imagem em WebP (até 1600 px de largura, sem EXIF/localização) antes de qualquer gravação.
    let processed: ProcessedImage[];
    try {
        processed = await Promise.all(
            images.map(async (image) => toSafeWebp(Buffer.from(await image.arrayBuffer()), { width: 1600, height: 1600, fit: "inside" })),
        );
    } catch {
        return { ok: false, error: "Uma das imagens não pôde ser lida. Use JPG, PNG ou WebP." };
    }

    const replyToId = String(formData.get("replyToId") ?? "") || null;
    const quoteOfId = String(formData.get("quoteOfId") ?? "") || null;
    const poll = parsePollOptions(formData.getAll("pollOptions"));
    if (poll.error) {
        return { ok: false, error: poll.error };
    }

    try {
        await services.interactions.submitProfilePost({ body, category, replyToId, quoteOfId, pollOptions: poll.options, images: processed });
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível enviar agora." };
    }
    return { ok: true };
}
