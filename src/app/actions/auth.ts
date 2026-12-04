"use server";

// Ações de autenticação (MOCK). Com o Supabase, troque o corpo por
// supabase.auth.signInWithPassword / signUp / signOut (veja docs/backend.md, passo 6).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mockAuthors } from "@/lib/mock/data";
import { MOCK_SESSION_COOKIE } from "@/lib/services/mock";

export interface AuthFormState {
    error?: string;
    fieldErrors?: Partial<Record<"email" | "password" | "nickname" | "age" | "terms", string>>;
    /** Valores enviados (sem senha), para o formulário não perder o que foi digitado. */
    values?: { email?: string; nickname?: string };
}

/** Aceita só caminhos internos (evita redirecionamento aberto). */
function safeRedirect(value: FormDataEntryValue | null): string {
    const path = String(value ?? "");
    return path.startsWith("/") && !path.startsWith("//") ? path : "/";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const fieldErrors: AuthFormState["fieldErrors"] = {};

    if (!EMAIL_PATTERN.test(email)) {
        fieldErrors.email = "Digite um e-mail válido, como nome@exemplo.com.";
    }
    if (password.length < 8) {
        fieldErrors.password = "A senha tem pelo menos 8 caracteres.";
    }
    if (Object.keys(fieldErrors).length > 0) {
        return { fieldErrors, values: { email } };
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
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const nickname = String(formData.get("nickname") ?? "").trim();
    const fieldErrors: AuthFormState["fieldErrors"] = {};

    if (!/^[A-Za-z0-9._-]{3,20}$/.test(nickname)) {
        fieldErrors.nickname = "Use de 3 a 20 caracteres: letras, números, ponto, hífen ou sublinhado.";
    }
    if (!EMAIL_PATTERN.test(email)) {
        fieldErrors.email = "Digite um e-mail válido, como nome@exemplo.com.";
    }
    if (password.length < 8) {
        fieldErrors.password = "Use pelo menos 8 caracteres.";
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

    await startMockSession(mockAuthors.lucas.id);
    redirect("/?welcome=1");
}

export async function logout() {
    const store = await cookies();
    store.delete(MOCK_SESSION_COOKIE);
    redirect("/");
}
