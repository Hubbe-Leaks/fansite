"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { changeEmail, changeNickname, changePassword, deleteMyAccount, exportMyData, type AccountResult } from "@/app/actions/account";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { SettingsCard } from "@/components/SettingsCard/SettingsCard";
import { TextField } from "@/components/TextField/TextField";
import { emailError, newPasswordError, NICKNAME_PATTERN } from "@/lib/validation";
import type { Viewer } from "@/types";
import "./settings-panel.css";

interface SettingsPanelProps {
    viewer: Viewer;
    nicknameChangesLeft: number;
}

type Section = "email" | "nickname" | "password" | "export" | "delete";
type Status = { section: Section; kind: "success" | "error"; message: string } | null;

/**
 * Configurações da conta: e-mail, apelido, senha, cópia dos dados e exclusão (LGPD).
 * Cada formulário valida na tela, chama a ação no servidor e mostra o resultado no próprio cartão.
 */
export function SettingsPanel({ viewer, nicknameChangesLeft }: SettingsPanelProps) {
    const [status, setStatus] = useState<Status>(null);
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const [pending, setPending] = useState<Section | null>(null);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [changesLeft, setChangesLeft] = useState(nicknameChangesLeft);
    const [, startTransition] = useTransition();

    /** Envia uma seção: limpa avisos, chama a ação e mostra sucesso, erro geral ou erros por campo. */
    function submit(section: Section, form: HTMLFormElement, action: () => Promise<AccountResult>, onSuccess?: () => void) {
        setStatus(null);
        setPending(section);
        startTransition(async () => {
            const result = await action();
            setPending(null);
            setErrors(result.fieldErrors ?? {});
            if (result.ok) {
                setStatus(result.message ? { section, kind: "success", message: result.message } : null);
                form.reset();
                onSuccess?.();
            } else if (result.error) {
                setStatus({ section, kind: "error", message: result.error });
            }
        });
    }

    function submitEmail(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const email = String(data.get("email") ?? "").trim().toLowerCase();
        const confirm = String(data.get("emailConfirm") ?? "").trim().toLowerCase();
        const password = String(data.get("emailPassword") ?? "");
        const next: Partial<Record<string, string>> = {};
        const invalid = emailError(email);
        if (invalid) {
            next.email = invalid;
        } else if (email === viewer.email.toLowerCase()) {
            next.email = "Esse já é o seu e-mail atual.";
        }
        if (!next.email && confirm !== email) {
            next.emailConfirm = "Os e-mails não são iguais. Digite o novo e-mail de novo.";
        }
        if (!password) {
            next.emailPassword = "Digite a sua senha atual para confirmar.";
        }
        setErrors(next);
        if (Object.keys(next).length === 0) {
            submit("email", event.currentTarget, () => changeEmail(email, password));
        }
    }

    function submitNickname(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const nickname = String(new FormData(event.currentTarget).get("nickname") ?? "").trim();
        if (!NICKNAME_PATTERN.test(nickname)) {
            setErrors({ nickname: "Use de 3 a 20 caracteres: letras, números, ponto, hífen ou sublinhado." });
            return;
        }
        if (nickname === viewer.nickname) {
            setErrors({ nickname: "Esse já é o seu apelido." });
            return;
        }
        submit("nickname", event.currentTarget, () => changeNickname(nickname), () => setChangesLeft((value) => Math.max(0, value - 1)));
    }

    function submitPassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const current = String(data.get("currentPassword") ?? "");
        const password = String(data.get("newPassword") ?? "");
        const confirm = String(data.get("newPasswordConfirm") ?? "");
        const next: Partial<Record<string, string>> = {};
        if (!current) {
            next.currentPassword = "Digite a sua senha atual.";
        }
        const invalid = newPasswordError(password);
        if (invalid) {
            next.newPassword = invalid;
        } else if (password === current) {
            next.newPassword = "A nova senha precisa ser diferente da atual.";
        }
        if (!next.newPassword && confirm !== password) {
            next.newPasswordConfirm = "As senhas não são iguais. Digite a nova senha de novo.";
        }
        setErrors(next);
        if (Object.keys(next).length === 0) {
            submit("password", event.currentTarget, () => changePassword(current, password));
        }
    }

    function downloadData(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setStatus(null);
        setPending("export");
        startTransition(async () => {
            const result = await exportMyData();
            setPending(null);
            if (!result.ok || !result.json) {
                setStatus({ section: "export", kind: "error", message: result.error ?? "Não foi possível gerar o arquivo agora." });
                return;
            }
            const url = URL.createObjectURL(new Blob([result.json], { type: "application/json" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = `leaks-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
            link.click();
            URL.revokeObjectURL(url);
            setStatus({ section: "export", kind: "success", message: "Arquivo baixado. Ele está na pasta de downloads do seu aparelho." });
        });
    }

    function submitDelete(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const password = String(new FormData(event.currentTarget).get("deletePassword") ?? "");
        if (!password) {
            setErrors({ deletePassword: "Digite a sua senha para confirmar." });
            return;
        }
        submit("delete", event.currentTarget, () => deleteMyAccount(password), () => window.location.assign("/?conta=excluida"));
    }

    const feedback = (section: Section) =>
        status?.section === section ? (
            <p className={status.kind === "error" ? "settings-panel__error" : "settings-panel__feedback"} role={status.kind === "error" ? "alert" : "status"}>
                {status.message}
            </p>
        ) : null;

    return (
        <section className="settings-panel">
            <div className="settings-panel__container">
                <div className="settings-panel__intro">
                    <h1 className="settings-panel__title">Configurações da conta</h1>
                    <p className="settings-panel__note">
                        <Icon name="info" size={18} className="settings-panel__note-icon" />
                        <span>
                            Foto, banner, cor do nick e curtida ficam no seu perfil.{" "}
                            <Link className="settings-panel__link" href={`/profile/${encodeURIComponent(viewer.nickname)}`}>
                                Ir para o meu perfil
                            </Link>
                        </span>
                    </p>
                </div>

                <SettingsCard title="E-mail" description="Usado para entrar e para avisos importantes da conta. Nunca aparece no site.">
                    <form className="settings-panel__form" onSubmit={submitEmail} noValidate>
                        <p className="settings-panel__hint">
                            E-mail atual: <strong>{viewer.email}</strong>
                        </p>
                        <TextField label="Novo e-mail" name="email" type="email" autoComplete="email" error={errors.email} />
                        <TextField
                            label="Confirmar novo e-mail"
                            name="emailConfirm"
                            type="email"
                            autoComplete="off"
                            hint="Digite de novo para evitar erro de digitação."
                            error={errors.emailConfirm}
                        />
                        <TextField
                            label="Senha atual"
                            name="emailPassword"
                            type="password"
                            autoComplete="current-password"
                            hint="Para sua segurança, confirme a senha antes de trocar o e-mail."
                            error={errors.emailPassword}
                        />
                        <Button type="submit" variant="primary" className="settings-panel__submit" isLoading={pending === "email"}>
                            Salvar e-mail
                        </Button>
                        {feedback("email")}
                    </form>
                </SettingsCard>

                <SettingsCard title="Apelido" description="Seu nome no site. Trocas extras vêm com insígnias Prata ou Ouro.">
                    <form className="settings-panel__form" onSubmit={submitNickname} noValidate>
                        <TextField
                            label="Novo apelido"
                            name="nickname"
                            defaultValue={viewer.nickname}
                            autoComplete="nickname"
                            hint="De 3 a 20 caracteres: letras, números, ponto, hífen ou sublinhado."
                            error={errors.nickname}
                            disabled={changesLeft <= 0}
                        />
                        <p className="settings-panel__hint">
                            {changesLeft > 0 ? `Trocas disponíveis: ${changesLeft}` : "Você não tem trocas disponíveis agora."}
                        </p>
                        <Button type="submit" variant="primary" className="settings-panel__submit" isLoading={pending === "nickname"} isDisabled={changesLeft <= 0}>
                            Salvar apelido
                        </Button>
                        {feedback("nickname")}
                    </form>
                </SettingsCard>

                <SettingsCard title="Senha">
                    <form className="settings-panel__form" onSubmit={submitPassword} noValidate>
                        <TextField label="Senha atual" name="currentPassword" type="password" autoComplete="current-password" error={errors.currentPassword} />
                        <TextField
                            label="Nova senha"
                            name="newPassword"
                            type="password"
                            autoComplete="new-password"
                            hint="Pelo menos 8 caracteres."
                            error={errors.newPassword}
                        />
                        <TextField
                            label="Confirmar nova senha"
                            name="newPasswordConfirm"
                            type="password"
                            autoComplete="new-password"
                            error={errors.newPasswordConfirm}
                        />
                        <Button type="submit" variant="primary" className="settings-panel__submit" isLoading={pending === "password"}>
                            Trocar senha
                        </Button>
                        <p className="settings-panel__hint">
                            Esqueceu a senha atual? <Link className="settings-panel__link" href="/forgot-password">Redefinir pelo e-mail</Link>
                        </p>
                        {feedback("password")}
                    </form>
                </SettingsCard>

                <SettingsCard title="Seus dados" description="Baixe uma cópia de tudo o que guardamos sobre a sua conta, em um arquivo JSON (LGPD).">
                    <form className="settings-panel__form" onSubmit={downloadData}>
                        <Button type="submit" variant="secondary" className="settings-panel__submit" isLoading={pending === "export"}>
                            Baixar meus dados
                        </Button>
                        {feedback("export")}
                    </form>
                </SettingsCard>

                <SettingsCard
                    title="Excluir conta"
                    description="Sua conta é apagada na hora. Seus comentários e publicações com perfil ficam com o autor “Conta excluída”. Esta ação não pode ser desfeita."
                    isDanger
                >
                    {isConfirmingDelete ? (
                        <form className="settings-panel__form" onSubmit={submitDelete} noValidate>
                            <p className="settings-panel__warning" role="alert">
                                Tem certeza? Você perde suas insígnias, recompensas e o seu apelido.
                            </p>
                            <TextField
                                label="Senha"
                                name="deletePassword"
                                type="password"
                                autoComplete="current-password"
                                hint="Digite a sua senha para confirmar a exclusão."
                                error={errors.deletePassword}
                            />
                            <div className="settings-panel__actions">
                                <Button type="submit" variant="danger" isLoading={pending === "delete"}>
                                    Sim, excluir minha conta
                                </Button>
                                <Button variant="tertiary" onClick={() => setIsConfirmingDelete(false)}>
                                    Cancelar
                                </Button>
                            </div>
                            {feedback("delete")}
                        </form>
                    ) : (
                        <Button variant="secondary" className="settings-panel__submit" onClick={() => setIsConfirmingDelete(true)}>
                            Excluir conta
                        </Button>
                    )}
                </SettingsCard>
            </div>
        </section>
    );
}
