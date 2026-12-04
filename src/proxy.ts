import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseEnabled, SESSION_COOKIE_OPTIONS, supabaseEnv } from "@/lib/supabase/env";

/**
 * Renova a sessão do Supabase a cada navegação (o token de acesso dura 1 h).
 * Não decide permissão: cada página, Server Action e a RLS do banco conferem o usuário de novo.
 */
export async function proxy(request: NextRequest) {
    if (!isSupabaseEnabled()) {
        return NextResponse.next();
    }

    let response = NextResponse.next({ request });
    const { url, anonKey } = supabaseEnv();
    const supabase = createServerClient(url, anonKey, {
        cookieOptions: SESSION_COOKIE_OPTIONS,
        cookies: {
            getAll: () => request.cookies.getAll(),
            setAll: (list, headers) => {
                list.forEach(({ name, value }) => request.cookies.set(name, value));
                response = NextResponse.next({ request });
                list.forEach(({ name, value, options }) => response.cookies.set(name, value, { ...options, ...SESSION_COOKIE_OPTIONS }));
                // Cabeçalhos anti-cache que a biblioteca pede ao renovar o token.
                Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
            },
        },
    });

    // Valida o JWT e, se preciso, troca o token vencido pelo novo (grava nos cookies acima).
    await supabase.auth.getClaims();
    return response;
}

export const config = {
    matcher: [
        // Fora: arquivos estáticos, imagens, a rota anônima (nunca toca em sessão) e as imagens do mock.
        "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|opengraph-image|robots.txt|sitemap.xml|brand/|api/anonymous-posts|api/mock-media|api/cron).*)",
    ],
};
