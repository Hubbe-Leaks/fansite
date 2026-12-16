"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { requestPasswordReset, resetPassword } from "@/app/actions/account";
import { Button } from "@/components/Button/Button";
import { TextField } from "@/components/TextField/TextField";
import { emailError, newPasswordError } from "@/lib/validation";
import "./auth-forms.css";

/** Pede o link de redefinição por e-mail. A confirmação é a mesma para qualquer e-mail (não revela quem tem conta). */
export function ForgotPasswordForm() {
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [error, setError] = useState<string | null>(null);
    const [sent, setSent] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
        const invalid = emailError(email);
        setError(null);
        if (invalid) {
            setErrors({ email: invalid });
            return;
        }
        setErrors({});
        startTransition(async () => {
            const result = await requestPasswordReset(email);
            setErrors(result.fieldErrors ?? {});
            if (result.ok) {
                setSent(result.message ?? "Enviamos o link para o seu e-mail.");
            } else if (result.error) {
                setError(result.error);
            }
        });
    }

    if (sent) {
        return (
            <div className="auth-form">
                <p className="auth-form__success" role="status">
                    {sent}
                </p>
                <p className="auth-form__switch">
                    Lembrou a senha? <Link href="/login">Entrar</Link>
                </p>
            </div>
        );
    }

    return (
        <form className="auth-form" onSubmit={submit} noValidate>
            <TextField label="E-mail da conta" name="email" type="email" autoComplete="email" required error={errors.email} />
            {error && (
                <p className="auth-form__error" role="alert">
                    {error}
                </p>
            )}
            <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
                Enviar link
            </Button>
            <p className="auth-form__switch">
                Lembrou a senha? <Link href="/login">Entrar</Link>
            </p>
        </form>
    );
}

/** Cria a senha nova depois de abrir o link do e-mail; ao terminar, leva para o feed já conectado. */
export function ResetPasswordForm() {
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const password = String(data.get("newPassword") ?? "");
        const confirm = String(data.get("confirm") ?? "");
        const next: Partial<Record<string, string>> = {};
        const invalid = newPasswordError(password);
        if (invalid) {
            next.newPassword = invalid;
        } else if (confirm !== password) {
            next.confirm = "As senhas não são iguais. Digite a nova senha de novo.";
        }
        setErrors(next);
        setError(null);
        if (Object.keys(next).length > 0) {
            return;
        }
        startTransition(async () => {
            const result = await resetPassword(password, confirm);
            setErrors(result.fieldErrors ?? {});
            if (result.ok) {
                window.location.assign("/?senha=redefinida");
            } else if (result.error) {
                setError(result.error);
            }
        });
    }

    return (
        <form className="auth-form" onSubmit={submit} noValidate>
            <TextField
                label="Nova senha"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                hint="Pelo menos 8 caracteres."
                required
                error={errors.newPassword}
            />
            <TextField label="Confirmar nova senha" name="confirm" type="password" autoComplete="new-password" required error={errors.confirm} />
            {error && (
                <p className="auth-form__error" role="alert">
                    {error}
                </p>
            )}
            <Button type="submit" variant="primary" fullWidth isLoading={isPending}>
                Salvar nova senha
            </Button>
        </form>
    );
}
