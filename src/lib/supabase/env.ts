/** true quando o site deve usar o Supabase (LEAKS_DATA_SOURCE=supabase e chaves preenchidas). */
export function isSupabaseEnabled(): boolean {
    return process.env.LEAKS_DATA_SOURCE === "supabase" && Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

/**
 * O modo de exemplo (mock) aceita qualquer senha e confia num cookie simples: serve só para testar no próprio PC.
 * Em qualquer publicação na Vercel (produção ou prévia) ele fica DESLIGADO, mesmo sem Supabase configurado.
 */
export function isMockLoginAllowed(): boolean {
    return !process.env.VERCEL && process.env.LEAKS_ALLOW_MOCK_LOGIN !== "false";
}

export function supabaseEnv(): { url: string; anonKey: string } {
    const url = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
        throw new Error("Supabase não configurado: preencha SUPABASE_URL e SUPABASE_ANON_KEY no .env.local.");
    }
    return { url, anonKey };
}

export const SESSION_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
};
