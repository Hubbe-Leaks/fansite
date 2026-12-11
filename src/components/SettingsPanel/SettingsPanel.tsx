"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { SettingsCard } from "@/components/SettingsCard/SettingsCard";
import { TextField } from "@/components/TextField/TextField";
import type { Viewer } from "@/types";
import "./settings-panel.css";

interface SettingsPanelProps {
    viewer: Viewer;
}

type Status = { section: string; message: string } | null;

/** Configurações da conta: só dados pessoais e de acesso. A personalização fica no perfil. */
export function SettingsPanel({ viewer }: SettingsPanelProps) {
    const [status, setStatus] = useState<Status>(null);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // MOCK: cada formulário só confirma na tela. Com o Supabase, chame a Server Action correspondente.
    function fakeSave(section: string, message: string) {
        return (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            setStatus({ section, message });
        };
    }

    function submitEmail(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const email = String(data.get("email") ?? "").trim().toLowerCase();
        const confirm = String(data.get("emailConfirm") ?? "").trim().toLowerCase();
        const next: Record<string, string> = {};
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            next.email = "Digite um e-mail válido, como nome@exemplo.com.";
        } else if (email === viewer.email.toLowerCase()) {
            next.email = "Esse já é o seu e-mail atual.";
        }
        if (!next.email && confirm !== email) {
            next.emailConfirm = "Os e-mails não são iguais. Digite o novo e-mail de novo.";
        }
        if (!String(data.get("emailPassword") ?? "")) {
            next.emailPassword = "Digite a sua senha atual para confirmar.";
        }
        setErrors(next);
        setStatus(null);
        if (Object.keys(next).length === 0) {
            setStatus({ section: "email", message: "Enviamos um link de confirmação para o novo e-mail." });
            event.currentTarget.reset();
        }
    }

    function submitPassword(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const current = String(data.get("currentPassword") ?? "");
        const password = String(data.get("newPassword") ?? "");
        const confirm = String(data.get("newPasswordConfirm") ?? "");
        const next: Record<string, string> = {};
        if (!current) {
            next.currentPassword = "Digite a sua senha atual.";
        }
        if (password.length < 8) {
            next.newPassword = "Use pelo menos 8 caracteres.";
        } else if (password === current) {
            next.newPassword = "A nova senha precisa ser diferente da atual.";
        }
        if (!next.newPassword && confirm !== password) {
            next.newPasswordConfirm = "As senhas não são iguais. Digite a nova senha de novo.";
        }
        setErrors(next);
        setStatus(null);
        if (Object.keys(next).length === 0) {
            setStatus({ section: "password", message: "Senha alterada." });
            event.currentTarget.reset();
        }
    }

    const feedback = (section: string) =>
        status?.section === section ? (
            <p className="settings-panel__feedback" role="status">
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
                        <Button type="submit" variant="primary" className="settings-panel__submit">
                            Salvar e-mail
                        </Button>
                        {feedback("email")}
                    </form>
                </SettingsCard>

                <SettingsCard title="Apelido" description="Você pode trocar uma vez. Trocas extras vêm com insígnias Prata ou Ouro.">
                    <form className="settings-panel__form" onSubmit={fakeSave("nickname", "Apelido atualizado.")}>
                        <TextField label="Novo apelido" name="nickname" defaultValue={viewer.nickname} autoComplete="nickname" />
                        <p className="settings-panel__hint">Trocas disponíveis: 1</p>
                        <Button type="submit" variant="primary" className="settings-panel__submit">
                            Salvar apelido
                        </Button>
                        {feedback("nickname")}
                    </form>
                </SettingsCard>

                <SettingsCard
                    title="Conta do hotel"
                    description="Em breve você vai poder vincular sua conta do hotel para comprovar que o nick é seu e ganhar a insígnia Verificado. Não afeta publicações anônimas."
                >
                    <div className="settings-panel__form">
                        <Button variant="secondary" className="settings-panel__submit" isDisabled aria-describedby="hotel-link-hint">
                            Em breve
                        </Button>
                        <p id="hotel-link-hint" className="settings-panel__hint">
                            A integração com o hotel ainda está em desenvolvimento.
                        </p>
                    </div>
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
                        <Button type="submit" variant="primary" className="settings-panel__submit">
                            Trocar senha
                        </Button>
                        {feedback("password")}
                    </form>
                </SettingsCard>

                <SettingsCard title="Seus dados" description="Baixe uma cópia de tudo o que guardamos sobre a sua conta (LGPD).">
                    <form className="settings-panel__form" onSubmit={fakeSave("export", "Preparando o arquivo. Você recebe o link por e-mail.")}>
                        <Button type="submit" variant="secondary" className="settings-panel__submit">
                            Baixar meus dados
                        </Button>
                        {feedback("export")}
                    </form>
                </SettingsCard>

                <SettingsCard
                    title="Excluir conta"
                    description="Seus comentários e publicações com perfil ficam com o autor “Conta excluída”. Esta ação não pode ser desfeita."
                    isDanger
                >
                    {isConfirmingDelete ? (
                        <form className="settings-panel__form" onSubmit={fakeSave("delete", "Pedido de exclusão registrado. Seus dados serão apagados em até 30 dias.")}>
                            <p className="settings-panel__warning" role="alert">
                                Tem certeza? Você perde suas insígnias e recompensas.
                            </p>
                            <div className="settings-panel__actions">
                                <Button type="submit" variant="danger">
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
