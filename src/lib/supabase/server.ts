import "server-only";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/supabase";
import { SESSION_COOKIE_OPTIONS, supabaseEnv } from "./env";

/**
 * Cliente com a sessão de quem está navegando (Server Components, Server Actions e Route Handlers).
 * Usa a chave anon: tudo passa pela RLS do banco, que é a proteção de verdade.
 */
export async function createSupabaseServerClient() {
    const store = await cookies();
    const { url, anonKey } = supabaseEnv();
    return createServerClient<Database>(url, anonKey, {
        cookieOptions: SESSION_COOKIE_OPTIONS,
        cookies: {
            getAll: () => store.getAll(),
            setAll: (list) => {
                try {
                    list.forEach(({ name, value, options }) => store.set(name, value, { ...options, ...SESSION_COOKIE_OPTIONS }));
                } catch {
                }
            },
        },
    });
}

/**
 * Id de quem está logado, com o JWT verificado (getClaims valida a assinatura, não só lê o cookie).
 * Fica em cache durante a mesma requisição, para layout e página não verificarem a sessão duas vezes.
 */
export const getVerifiedUserId = cache(async (): Promise<{ id: string; email: string | null } | null> => {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) {
        return null;
    }
    return { id: data.claims.sub, email: typeof data.claims.email === "string" ? data.claims.email : null };
});
