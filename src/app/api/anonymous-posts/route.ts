// Rota da publicação ANÔNIMA — a parte mais sensível do site.
//
// Garantias (não mude sem reler docs/backend.md, passo 5):
// - nunca lê cookies, sessão, IP ou cabeçalhos de identificação (o proxy nem roda aqui; o navegador chama com
//   credentials: "omit"). O único cabeçalho lido é o token aleatório do dispositivo, usado só no limite diário;
// - grava com author_id = null e is_anonymous = true, sem nada que ligue a uma conta;
// - imagens recriadas com sharp (sem EXIF, nome aleatório);
// - devolve só o código de acompanhamento; o banco guarda apenas o HMAC dele;
// - não registra nada em log sobre quem enviou.
import { randomUUID } from "node:crypto";
import {
    ANONYMOUS_DAILY_LIMIT,
    createTrackingCode,
    deviceHash,
    hashTrackingCode,
} from "@/lib/anonymous";
import { CATEGORIES, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST } from "@/lib/constants";
import { slugify } from "@/lib/format";
import { parsePollOptions } from "@/lib/poll";
import { toSafeWebp, type ProcessedImage } from "@/lib/images";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseEnabled } from "@/lib/supabase/env";
import type { PostCategory, SubmitResult } from "@/types";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 5 imagens de 5 MB + texto: acima disso, recusa antes de ler o corpo. */
const MAX_BODY_BYTES = (MAX_IMAGES_PER_POST * MAX_IMAGE_SIZE_MB + 1) * 1024 * 1024;

function reply(result: SubmitResult, status = 200) {
    return Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

/** Horário só com a hora cheia: dificulta cruzar o envio com registros de acesso de terceiros. */
function roundedToHour(): string {
    const now = new Date();
    now.setUTCMinutes(0, 0, 0);
    return now.toISOString();
}

export async function POST(request: Request) {
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > MAX_BODY_BYTES) {
        return reply({ ok: false, error: `Envio grande demais. Use até ${MAX_IMAGES_PER_POST} imagens de ${MAX_IMAGE_SIZE_MB} MB.` }, 413);
    }

    let formData: FormData;
    try {
        formData = await request.formData();
    } catch {
        return reply({ ok: false, error: "Não foi possível ler o envio. Tente de novo." }, 400);
    }

    const body = String(formData.get("body") ?? "").trim();
    const category = String(formData.get("category") ?? "") as PostCategory;
    const replyToId = String(formData.get("replyToId") ?? "") || null;
    // Atualização e citação são excludentes: a atualização tem prioridade.
    const quoteOfId = replyToId ? null : String(formData.get("quoteOfId") ?? "") || null;
    const poll = parsePollOptions(formData.getAll("pollOptions"));
    const images = formData.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);

    if (!body) {
        return reply({ ok: false, error: "Escreva o texto da publicação." }, 422);
    }
    if (body.length > 2000) {
        return reply({ ok: false, error: "Use no máximo 2.000 caracteres." }, 422);
    }
    if (!CATEGORIES.includes(category)) {
        return reply({ ok: false, error: "Escolha uma categoria." }, 422);
    }
    if (images.length > MAX_IMAGES_PER_POST) {
        return reply({ ok: false, error: `Envie no máximo ${MAX_IMAGES_PER_POST} imagens.` }, 422);
    }
    if (images.some((image) => image.size > MAX_IMAGE_SIZE_MB * 1024 * 1024)) {
        return reply({ ok: false, error: `Cada imagem pode ter até ${MAX_IMAGE_SIZE_MB} MB.` }, 422);
    }
    if (poll.error) {
        return reply({ ok: false, error: poll.error }, 422);
    }
    if ((replyToId && !UUID.test(replyToId)) || (quoteOfId && !UUID.test(quoteOfId))) {
        return reply({ ok: false, error: "A publicação marcada é inválida." }, 422);
    }

    // Sem Supabase: modo de exemplo (nada é gravado).
    if (!isSupabaseEnabled()) {
        return reply({ ok: true, trackingCode: createTrackingCode() }, 201);
    }

    // 1. Limite por dispositivo (token aleatório do navegador, nunca IP).
    const deviceToken = request.headers.get("x-device-token") ?? "";
    if (!UUID.test(deviceToken)) {
        return reply({ ok: false, error: "Não foi possível enviar. Recarregue a página e tente de novo." }, 400);
    }
    const admin = createSupabaseAdminClient();
    const { data: allowed, error: limitError } = await admin.rpc("bump_anonymous_limit", {
        p_device_hash: deviceHash(deviceToken),
        p_limit: ANONYMOUS_DAILY_LIMIT,
    });
    if (limitError) {
        return reply({ ok: false, error: "Não foi possível enviar agora. Tente de novo em instantes." }, 503);
    }
    if (!allowed) {
        return reply({ ok: false, error: `Limite de ${ANONYMOUS_DAILY_LIMIT} publicações anônimas por dia. Tente amanhã.` }, 429);
    }

    // 2. Imagens recriadas antes de qualquer gravação.
    let processed: ProcessedImage[];
    try {
        processed = await Promise.all(
            images.map(async (image) => toSafeWebp(Buffer.from(await image.arrayBuffer()), { width: 1600, height: 1600, fit: "inside" })),
        );
    } catch {
        return reply({ ok: false, error: "Uma das imagens não pôde ser lida. Use JPG, PNG ou WebP." }, 422);
    }

    // 3. Atualização e citação só podem marcar um post público.
    if (replyToId || quoteOfId) {
        const { data } = await admin.from("public_posts").select("id").eq("id", (replyToId ?? quoteOfId) as string).maybeSingle();
        if (!data) {
            return reply({ ok: false, error: "A publicação que você quer marcar não está disponível." }, 422);
        }
    }

    // 4. Post sem autor + código (só o HMAC vai para o banco).
    const trackingCode = createTrackingCode();
    const { data: post, error: postError } = await admin
        .from("posts")
        .insert({
            slug: `${slugify(body).slice(0, 60) || "publicacao"}-${randomUUID().slice(0, 6)}`,
            body,
            category,
            is_anonymous: true,
            author_id: null,
            reply_to_id: replyToId,
            quote_of_id: quoteOfId,
            status: "new",
            tracking_code_hash: hashTrackingCode(trackingCode),
            submitted_at: roundedToHour(),
        })
        .select("id")
        .single();
    if (postError || !post) {
        return reply({ ok: false, error: "Não foi possível enviar agora. Tente de novo em instantes." }, 503);
    }

    // 5. Enquete (opções passam pela fila junto com o texto); se falhar, desfaz o post.
    if (poll.options.length > 0) {
        const { error } = await admin.from("poll_options").insert(poll.options.map((label, position) => ({ post_id: post.id, position, label })));
        if (error) {
            await admin.from("posts").delete().eq("id", post.id);
            return reply({ ok: false, error: "Não foi possível salvar a enquete agora. Tente de novo." }, 503);
        }
    }

    // 6. Arquivos e linhas das imagens; se algo falhar, desfaz tudo.
    if (processed.length > 0) {
        const uploaded: string[] = [];
        try {
            for (const image of processed) {
                const path = `${post.id}/${randomUUID()}.webp`;
                const { error } = await admin.storage
                    .from("post-images")
                    .upload(path, image.data, { contentType: "image/webp", cacheControl: "3600", upsert: false });
                if (error) {
                    throw error;
                }
                uploaded.push(path);
            }
            const { error } = await admin.from("post_images").insert(
                processed.map((image, index) => ({
                    post_id: post.id,
                    storage_path: uploaded[index],
                    width: image.width,
                    height: image.height,
                    alt: `Imagem ${index + 1} de ${processed.length} enviada com a publicação`,
                    position: index,
                })),
            );
            if (error) {
                throw error;
            }
        } catch {
            if (uploaded.length > 0) {
                await admin.storage.from("post-images").remove(uploaded);
            }
            await admin.from("posts").delete().eq("id", post.id);
            return reply({ ok: false, error: "Não foi possível enviar as imagens agora. Tente de novo." }, 503);
        }
    }

    return reply({ ok: true, trackingCode }, 201);
}
