"use server";

// Post LEAK (só equipe). O banco confere o papel de novo (create_leak_post) e grava no registro de ações.
import { revalidatePath } from "next/cache";
import { CALENDAR_TYPE_LABELS, CATEGORIES, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST } from "@/lib/constants";
import { toBlurredWebp, toSafeWebp } from "@/lib/images";
import { services } from "@/lib/services";
import type { CalendarDateType, PostCategory } from "@/types";

export interface LeakResult {
    ok: boolean;
    error?: string;
    slug?: string;
}

const isIsoDate = (value: string) => !Number.isNaN(Date.parse(value));

/**
 * Recebe o formulário do LEAK. As datas chegam em ISO (convertidas no navegador, no fuso de quem preenche).
 * Cada imagem vira o original (WebP, sem EXIF) + uma versão desfocada para o teaser.
 */
export async function createLeakPost(formData: FormData): Promise<LeakResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer || (viewer.role !== "editor" && viewer.role !== "admin")) {
        return { ok: false, error: "Apenas a equipe pode publicar posts LEAK." };
    }
    const field = (name: string) => String(formData.get(name) ?? "").trim();
    const title = field("title");
    const body = field("body");
    const category = field("category");
    const publishAt = field("publishAt") || null;
    const revealAt = field("revealAt") || null;
    const calendarDate = field("calendarDate");
    const calendarType = field("calendarType");
    const images = formData.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);

    if (!title || title.length > 120) {
        return { ok: false, error: "A manchete precisa ter de 1 a 120 caracteres." };
    }
    if (!body || body.length > 2000) {
        return { ok: false, error: "O texto precisa ter de 1 a 2.000 caracteres." };
    }
    if (!CATEGORIES.includes(category as PostCategory)) {
        return { ok: false, error: "Categoria inválida." };
    }
    if ((publishAt && !isIsoDate(publishAt)) || (revealAt && !isIsoDate(revealAt))) {
        return { ok: false, error: "Data inválida." };
    }
    if (calendarDate && (!/^\d{4}-\d{2}-\d{2}$/.test(calendarDate) || !(calendarType in CALENDAR_TYPE_LABELS))) {
        return { ok: false, error: "Data do calendário inválida." };
    }
    if (images.length > MAX_IMAGES_PER_POST || images.some((image) => image.size > MAX_IMAGE_SIZE_MB * 1024 * 1024)) {
        return { ok: false, error: `Envie até ${MAX_IMAGES_PER_POST} imagens de até ${MAX_IMAGE_SIZE_MB} MB.` };
    }

    let processed: { original: Awaited<ReturnType<typeof toSafeWebp>>; blurred: Buffer }[];
    try {
        processed = await Promise.all(
            images.map(async (image) => {
                const original = await toSafeWebp(Buffer.from(await image.arrayBuffer()), { width: 1600, height: 1600, fit: "inside" });
                return { original, blurred: await toBlurredWebp(original.data) };
            }),
        );
    } catch {
        return { ok: false, error: "Uma das imagens não pôde ser lida. Use JPG, PNG ou WebP." };
    }

    try {
        const slug = await services.moderation.createLeak({
            title,
            body,
            category: category as PostCategory,
            publishAt,
            teaserUntil: revealAt,
            calendar: calendarDate ? { date: calendarDate, type: calendarType as CalendarDateType, title } : null,
            images: processed,
        });
        revalidatePath("/", "layout");
        return { ok: true, slug };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível publicar agora." };
    }
}
