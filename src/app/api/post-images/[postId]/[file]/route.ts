import { isSupabaseEnabled } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Entrega uma imagem de post (bucket PRIVADO post-images). A leitura usa a sessão de quem pede:
 * a política do Storage só libera imagens de posts públicos — ou todas, para a equipe moderar.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ postId: string; file: string }> }) {
    const { postId, file } = await params;
    const name = file.endsWith(".webp") ? file.slice(0, -5) : "";
    const base = name.endsWith("-blur") ? name.slice(0, -5) : name;
    // Caminho estrito (<uuid>/<uuid>.webp ou <uuid>-blur.webp): nada de "../" ou outros buckets.
    if (!isSupabaseEnabled() || !UUID.test(postId) || !UUID.test(base)) {
        return new Response("Imagem não encontrada.", { status: 404 });
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.storage.from("post-images").download(`${postId}/${name}.webp`);
    if (error || !data) {
        // Mesmo 404 para "não existe" e "sem permissão": não revela o que há no bucket.
        return new Response("Imagem não encontrada.", { status: 404 });
    }

    return new Response(data.stream(), {
        headers: {
            "Content-Type": "image/webp",
            // private: só o navegador guarda. Uma CDN nunca reaproveita uma imagem vista pela equipe em moderação.
            "Cache-Control": "private, max-age=3600",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'",
        },
    });
}
