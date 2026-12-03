// Rota da publicação ANÔNIMA (MOCK).
// Regras do projeto que a versão real precisa manter (veja docs/backend.md, passo 5):
// - nunca ler cookies, sessão, IP ou headers de identificação nesta rota;
// - o cliente chama com `credentials: "omit"`;
// - imagens recriadas com sharp (sem EXIF, nome aleatório);
// - gravar com author_id = null e devolver só o código de acompanhamento.
import { CATEGORIES, MAX_IMAGE_SIZE_MB, MAX_IMAGES_PER_POST } from "@/lib/constants";
import type { PostCategory, SubmitResult } from "@/types";

export const dynamic = "force-dynamic";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O e 1/I, para evitar confusão

function createTrackingCode(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    return `HL-${Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("")}`;
}

function reply(result: SubmitResult, status = 200) {
    return Response.json(result, {
        status,
        headers: { "Cache-Control": "no-store" },
    });
}

export async function POST(request: Request) {
    let formData: FormData;
    try {
        formData = await request.formData();
    } catch {
        return reply({ ok: false, error: "Não foi possível ler o envio. Tente de novo." }, 400);
    }

    const body = String(formData.get("body") ?? "").trim();
    const category = String(formData.get("category") ?? "") as PostCategory;
    const images = formData.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);

    if (!body) {
        return reply({ ok: false, error: "Escreva o texto da publicação." }, 422);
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

    // TODO(supabase): verificar Turnstile, limite por dispositivo (hash do token), sharp e insert.
    return reply({ ok: true, trackingCode: createTrackingCode() }, 201);
}
