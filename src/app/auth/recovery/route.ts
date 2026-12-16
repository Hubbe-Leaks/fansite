import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseEnabled } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Destino do link de redefinição de senha. Aceita os dois formatos do Supabase (`?code=` ou `?token_hash=&type=recovery`),
 * abre a sessão e leva para a tela de senha nova. Link inválido ou vencido volta para "Esqueci minha senha".
 */
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl;
    const failure = NextResponse.redirect(new URL("/forgot-password?link=invalido", origin));
    if (!isSupabaseEnabled()) {
        return failure;
    }

    const supabase = await createSupabaseServerClient();
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");

    let ok = false;
    if (code) {
        ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    } else if (tokenHash && searchParams.get("type") === "recovery") {
        ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" })).error;
    }
    return ok ? NextResponse.redirect(new URL("/reset-password", origin)) : failure;
}
