import { timingSafeEqual } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseEnabled } from "@/lib/supabase/env";

// Limpeza diária do Storage (Cron da Vercel, gratuito no Hobby: veja vercel.json).
// Apaga pela API do Storage os arquivos que o banco colocou na fila (posts reprovados/apagados, contas excluídas).
// Protegida por CRON_SECRET: a Vercel envia "Authorization: Bearer <CRON_SECRET>".

export const dynamic = "force-dynamic";

const BATCH = 100;

function authorized(request: Request): boolean {
    const secret = process.env.CRON_SECRET;
    const header = request.headers.get("authorization") ?? "";
    if (!secret || secret.length < 32) {
        return false;
    }
    const expected = Buffer.from(`Bearer ${secret}`);
    const received = Buffer.from(header);
    // Comparação em tempo constante: não dá para descobrir o segredo medindo a resposta.
    return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function GET(request: Request) {
    if (!authorized(request)) {
        return new Response("Não autorizado.", { status: 401 });
    }
    if (!isSupabaseEnabled()) {
        return Response.json({ removed: 0, skipped: "sem Supabase" });
    }

    const admin = createSupabaseAdminClient();
    let removed = 0;
    let failed = 0;
    // Alguns lotes por execução, sem estourar o tempo da função.
    for (let round = 0; round < 10; round++) {
        const { data: batch, error } = await admin.rpc("claim_storage_cleanup", { p_limit: BATCH });
        if (error) {
            return Response.json({ removed, failed, error: "fila indisponível" }, { status: 500 });
        }
        if (!batch || batch.length === 0) {
            break;
        }
        const done: number[] = [];
        for (const bucket of ["post-images", "profile-media"] as const) {
            const items = batch.filter((item) => item.bucket === bucket);
            if (items.length === 0) {
                continue;
            }
            const { error: removeError } = await admin.storage.from(bucket).remove(items.map((item) => item.path));
            if (removeError) {
                failed += items.length; // ficam na fila e tentam de novo amanhã (até 5 vezes)
            } else {
                done.push(...items.map((item) => item.id));
            }
        }
        if (done.length > 0) {
            await admin.rpc("confirm_storage_cleanup", { p_ids: done });
            removed += done.length;
        }
        if (batch.length < BATCH) {
            break;
        }
    }
    return Response.json({ removed, failed }, { headers: { "Cache-Control": "no-store" } });
}
