"use server";

// Autenticação. Com LEAKS_DATA_SOURCE=supabase usa o Supabase Auth (sessão em cookies httpOnly);
// sem isso, cai no login de exemplo (mock), que aceita qualquer senha.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mockAuthors } from "@/lib/mock/data";
import { siteUrl } from "@/lib/seo";
import { MOCK_SESSION_COOKIE } from "@/lib/services/mock";
import { isMockLoginAllowed, isSupabaseEnabled } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthFormState {
    error?: string;
    fieldErrors?: Partial<Record<"email" | "password" | "nickname" | "age" | "terms", string>>;
    /** Valores enviados (sem senha), para o formulário não perder o que foi digitado. */
    values?: { email?: string; nickname?: string };
    /** Cadastro feito, mas o Supabase ainda pede confirmação de e-mail (configuração antiga do projeto). */
    notice?: string;
}

/** Aceita só caminhos internos (evita redirecionamento aberto). */
function safeRedirect(value: FormDataEntryValue | null): string {
    const path = String(value ?? "");
    return path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NICKNAME_PATTERN = /^[A-Za-z0-9._-]{3,20}$/;
const MAX_PASSWORD_LENGTH = 72; // limite do bcrypt usado pelo Supabase Auth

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
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
            if (error.code === "email_not_confirmed") {
                return { error: "Confirme seu e-mail antes de entrar. O link está na sua caixa de entrada.", values: { email } };
            }
            if (error.status === 429) {
                return { error: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", values: { email } };
            }
            // Mensagem única para e-mail inexistente e senha errada: não revela quais e-mails têm conta.
            return { error: "E-mail ou senha incorretos.", values: { email } };
        }
        redirect(safeRedirect(formData.get("redirectTo")));
    }

    if (!isMockLoginAllowed()) {
        return { error: "O login está temporariamente indisponível enquanto o site é configurado. Tente mais tarde.", values: { email } };
    }

    // Mock — contas de exemplo (qualquer senha com 8+ caracteres):
    // admin@ → Admin (Leaks) · editor@ → Editora · solido@ → cor sólida · brilho@ → nick brilhante · gradiente@ → nick gradiente
    // qualquer outro e-mail → membro comum (Rafa.Raros).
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
        fieldErrors.age = "É preciso ter a idade mínima para criar conta.";
    }
    if (formData.get("terms") !== "on") {
        fieldErrors.terms = "Aceite as regras e a Política de Privacidade para continuar.";
    }
    if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, values: { email, nickname } };
    }

    if (isSupabaseEnabled()) {
        const supabase = await createSupabaseServerClient();
        // Apelido é público: dá para avisar que já existe sem expor nada. (O banco também tem índice único.)
        const { data: taken } = await supabase
            .from("public_profiles")
            .select("id")
            .ilike("nickname", nickname.replace(/[\\%_]/g, "\\$&"))
            .maybeSingle();
        if (taken) {
            return { fieldErrors: { nickname: "Esse apelido já está em uso. Escolha outro." }, values: { email, nickname } };
        }

        // Sem confirmação de e-mail (desligada no Supabase): o cadastro já devolve a sessão e a pessoa entra direto.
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
        // Só chega aqui se a confirmação de e-mail ainda estiver ligada no projeto do Supabase.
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
        // scope "local": encerra só este navegador.
        await supabase.auth.signOut({ scope: "local" });
        redirect("/");
    }
    const store = await cookies();
    store.delete(MOCK_SESSION_COOKIE);
    redirect("/");
}
