import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import { supabaseEnv } from "./env";

/**
 * Cliente com a service role: IGNORA a RLS. Use só no servidor e só onde não existe dono para a RLS
 * conferir: arquivos do Storage, publicação anônima, rastreio pelo código e limpeza diária.
 * Para qualquer ação de quem está logado, use o cliente com sessão (createSupabaseServerClient).
 * A chave não tem NEXT_PUBLIC_ e este módulo é "server-only": não chega ao navegador.
 */
export function createSupabaseAdminClient() {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!key) {
        throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada.");
    }
    return createClient<Database>(supabaseEnv().url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
}
