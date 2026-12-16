"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mockAuthors } from "@/lib/mock/data";
import { CONTACT_EMAIL } from "@/lib/constants";
import { siteUrl } from "@/lib/seo";
import { MOCK_SESSION_COOKIE } from "@/lib/services/mock";
import { isMockLoginAllowed, isSupabaseEnabled } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { EMAIL_PATTERN, MAX_PASSWORD_LENGTH, NICKNAME_PATTERN } from "@/lib/validation";

export interface AuthFormState {
    error?: string;
    fieldErrors?: Partial<Record<"email" | "password" | "nickname" | "age" | "terms", string>>;
    values?: { email?: string; nickname?: string };
    notice?: string;
}

/** Aceita só caminhos internos (evita redirecionamento aberto). */
function safeRedirect(value: FormDataEntryValue | null): string {
    const path = String(value ?? "");
    return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";
}


async function startMockSession(authorId: string) {
    const store = await cookies();
    store.set(MOCK_SESSION_COOKIE, authorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 7,
    });
}

export async function login(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const fieldErrors: AuthFormState["fieldErrors"] = {};

    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
        fieldErrors.email = "Digite um e-mail válido, como nome@exemplo.com.";
    }
    if (password.length < 8 || password.length > MAX_PASSWORD_LENGTH) {
        fieldErrors.password = "A senha tem pelo menos 8 caracteres.";
    }
    if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, values: { email } };
    }

    if (isSupabaseEnabled()) {
        const supabase = await createSupabaseServerClient();
        const { data: session, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            if (error.code === "email_not_confirmed") {
                return { error: "Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada.", values: { email } };
            }
            if (error.status === 429) {
                return { error: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", values: { email } };
            }
            return { error: "E-mail ou senha incorretos.", values: { email } };
        }
        const { data: profile } = await supabase.from("profiles").select("banned_at").eq("id", session.user.id).maybeSingle();
        if (profile?.banned_at) {
            await supabase.auth.signOut({ scope: "local" });
            return { error: `Esta conta foi banida por descumprir as regras da comunidade. Se achar que foi engano, escreva para ${CONTACT_EMAIL}.`, values: { email } };
        }
        redirect(safeRedirect(formData.get("redirectTo")));
    }

    if (!isMockLoginAllowed()) {
        return { error: "O login está temporariamente indisponível enquanto o site é configurado. Tente mais tarde.", values: { email } };
    }

    const prefix = email.split("@")[0].toLowerCase();
    const byPrefix: Record<string, (typeof mockAuthors)[string]> = {
        admin: mockAuthors.leaks,
        editor: mockAuthors.duda,
        solido: mockAuthors.mari,
        brilho: mockAuthors.nina,
        gradiente: mockAuthors.lenda,
    };
    const author = byPrefix[prefix] ?? mockAuthors.rafa;
    await startMockSession(author.id);
    redirect(safeRedirect(formData.get("redirectTo")));
}

export async function signup(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const nickname = String(formData.get("nickname") ?? "").trim();
    const fieldErrors: AuthFormState["fieldErrors"] = {};

    if (!NICKNAME_PATTERN.test(nickname)) {
        fieldErrors.nickname = "Use de 3 a 20 caracteres: letras, números, ponto, hífen ou sublinhado.";
    }
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
        fieldErrors.email = "Digite um e-mail válido, como nome@exemplo.com.";
    }
    if (password.length < 8) {
        fieldErrors.password = "Use pelo menos 8 caracteres.";
    } else if (password.length > MAX_PASSWORD_LENGTH) {
        fieldErrors.password = `Use no máximo ${MAX_PASSWORD_LENGTH} caracteres.`;
    }
    if (formData.get("age") !== "on") {
        fieldErrors.age = "É preciso ter 18 anos ou mais para criar conta.";
    }
    if (formData.get("terms") !== "on") {
        fieldErrors.terms = "Aceite as regras e a Política de Privacidade para continuar.";
    }
    if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, values: { email, nickname } };
    }

    if (isSupabaseEnabled()) {
        const supabase = await createSupabaseServerClient();
        const { data: taken } = await supabase
            .from("public_profiles")
            .select("id")
            .ilike("nickname", nickname.replace(/[\\%_]/g, "\\$&"))
            .maybeSingle();
        if (taken) {
            return { fieldErrors: { nickname: "Esse apelido já está em uso. Escolha outro." }, values: { email, nickname } };
        }

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { nickname }, emailRedirectTo: `${siteUrl()}/auth/confirm` },
        });
        if (error) {
            if (error.code === "user_already_exists" || error.code === "email_exists") {
                return {
                    fieldErrors: { email: "Esse e-mail já tem conta. Entre com ele ou use outro e-mail." },
                    values: { email, nickname },
                };
            }
            if (error.code === "weak_password") {
                return { fieldErrors: { password: "Senha fraca. Use uma senha mais longa e difícil de adivinhar." }, values: { email, nickname } };
            }
            if (error.status === 429) {
                return { error: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", values: { email, nickname } };
            }
            console.error("[auth] signup", error.code);
            return { error: "Não foi possível criar a conta agora. Tente de novo em instantes.", values: { email, nickname } };
        }
        if (data.session) {
            redirect("/?welcome=1");
        }
        return {
            notice: `Quase lá! Enviamos um link de confirmação para ${email}. Abra o e-mail para ativar a conta.`,
            values: { email, nickname },
        };
    }

    if (!isMockLoginAllowed()) {
        return { error: "O cadastro está temporariamente indisponível enquanto o site é configurado. Tente mais tarde.", values: { email, nickname } };
    }
    await startMockSession(mockAuthors.lucas.id);
    redirect("/?welcome=1");
}

export async function logout() {
    if (isSupabaseEnabled()) {
        const supabase = await createSupabaseServerClient();
        await supabase.auth.signOut({ scope: "local" });
        redirect("/");
    }
    const store = await cookies();
    store.delete(MOCK_SESSION_COOKIE);
    redirect("/");
}
