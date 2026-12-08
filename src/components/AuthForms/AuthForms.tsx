"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/Button/Button";
import { TextField } from "@/components/TextField/TextField";
import { FANSITE_DISCLAIMER } from "@/lib/constants";
import "./auth-forms.css";

const INITIAL_STATE: AuthFormState = {};

/** Contas de teste mostradas abaixo do botão: só fora do site publicado (veja app/login/page.tsx). */
export type TestAccountsHint = "seed" | "mock" | null;

export function LoginForm({ redirectTo, testAccounts = null }: { redirectTo?: string; testAccounts?: TestAccountsHint }) {
    const [state, action, isPending] = useActionState(login, INITIAL_STATE);

    return (
        <form className="auth-form" action={action} noValidate>
            <input type="hidden" name="redirectTo" value={redirectTo ?? "/"} />
            <TextField
                label="E-mail"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={state.values?.email}
                error={state.fieldErrors?.email}
            />
            <TextField
                label="Senha"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                error={state.fieldErrors?.password}
            />
            {state.error && (
                <p className="auth-form__error" role="alert">
                    {state.error}
                </p>
            )}
            <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
                Entrar
            </Button>
            {testAccounts === "seed" && (
                <p className="auth-form__hint">
                    Banco local de teste, senha <code>leaks123</code>: <code>admin@leaks.com</code> (admin),{" "}
                    <code>editor@leaks.com</code> (editora), <code>rafa@leaks.com</code> (membro), <code>solido@leaks.com</code> (cor
                    sólida), <code>brilho@leaks.com</code> (nick brilhante) ou <code>gradiente@leaks.com</code> (nick gradiente).
                </p>
            )}
            {testAccounts === "mock" && (
                <p className="auth-form__hint">
                    Dados de exemplo (qualquer senha com 8+ caracteres): <code>admin@leaks.com</code> (admin),{" "}
                    <code>editor@leaks.com</code> (editora), <code>solido@leaks.com</code> (cor sólida), <code>brilho@leaks.com</code>{" "}
                    (nick brilhante), <code>gradiente@leaks.com</code> (nick gradiente) ou qualquer outro e-mail (membro).
                </p>
            )}
            <div className="auth-form__divider" role="separator" aria-label="ou">
                <span className="auth-form__divider-text" aria-hidden="true">
                    ou
                </span>
            </div>
            <div className="auth-form__alternative">
                <p className="auth-form__alternative-text">Ainda não tem conta? Leva menos de um minuto.</p>
                <Button href="/signup" variant="secondary" fullWidth>
                    Criar conta
                </Button>
            </div>
        </form>
    );
}

export function SignupForm() {
    const [state, action, isPending] = useActionState(signup, INITIAL_STATE);

    // Cadastro enviado: troca o formulário pelo próximo passo (confirmar o e-mail).
    if (state.notice) {
        return (
            <div className="auth-form">
                <p className="auth-form__success" role="status">
                    {state.notice}
                </p>
                <p className="auth-form__switch">
                    Já confirmou? <Link href="/login">Entrar</Link>
                </p>
            </div>
        );
    }

    return (
        <form className="auth-form" action={action} noValidate>
            <p className="auth-form__notice">{FANSITE_DISCLAIMER}</p>
            <TextField
                label="Apelido"
                name="nickname"
                autoComplete="nickname"
                required
                hint="Como você aparece no site. Não precisa ser seu nick no hotel."
                defaultValue={state.values?.nickname}
                error={state.fieldErrors?.nickname}
            />
            <TextField
                label="E-mail"
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={state.values?.email}
                error={state.fieldErrors?.email}
            />
            <TextField
                label="Senha"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                hint="Pelo menos 8 caracteres."
                error={state.fieldErrors?.password}
            />

            <div className="auth-form__checks">
                <CheckField name="age" error={state.fieldErrors?.age}>
                    Tenho 16 anos ou mais.
                </CheckField>
                <CheckField name="terms" error={state.fieldErrors?.terms}>
                    Li e aceito as <Link href="/faq?topic=rules">regras da comunidade</Link> e a{" "}
                    <Link href="/privacy">Política de Privacidade</Link>.
                </CheckField>
            </div>

            {state.error && (
                <p className="auth-form__error" role="alert">
                    {state.error}
                </p>
            )}

            <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
                Criar conta
            </Button>
            <p className="auth-form__switch">
                Já tem conta? <Link href="/login">Entrar</Link>
            </p>
        </form>
    );
}

function CheckField({ name, error, children }: { name: string; error?: string; children: React.ReactNode }) {
    const errorId = `${name}-error`;
    return (
        <div className="check-field">
            <label className="check-field__label">
                <input
                    className="check-field__input"
                    type="checkbox"
                    name={name}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                />
                <span>{children}</span>
            </label>
            {error && (
                <p id={errorId} className="check-field__error">
                    {error}
                </p>
            )}
        </div>
    );
}
