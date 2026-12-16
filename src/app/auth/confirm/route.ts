import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseEnabled } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["signup", "email", "recovery", "email_change", "invite", "magiclink"];

/**
 * Destino do link de confirmação do e-mail. Aceita os dois formatos do Supabase:
 * `?code=` (PKCE, o padrão) ou `?token_hash=&type=`. Depois, só redireciona para dentro do site.
 */
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl;
    const failure = NextResponse.redirect(new URL("/login?link=invalido", origin));
    if (!isSupabaseEnabled()) {
        return failure;
    }

    const supabase = await createSupabaseServerClient();
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type") as EmailOtpType | null;

    let ok = false;
    if (code) {
        ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    } else if (tokenHash && type && OTP_TYPES.includes(type)) {
        ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
    }
    if (!ok) {
        return failure;
    }
    if (type === "email_change") {
        return NextResponse.redirect(new URL("/?email=confirmado", origin));
    }
    if (type === "recovery") {
        return NextResponse.redirect(new URL("/reset-password", origin));
    }
    return NextResponse.redirect(new URL("/?welcome=1", origin));
}
