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
    isHubbeLinked: boolean;
}

type Status = { section: string; message: string } | null;

/** Configurações da conta: só dados pessoais e de acesso. A personalização fica no perfil. */
export function SettingsPanel({ viewer, isHubbeLinked }: SettingsPanelProps) {
    const [status, setStatus] = useState<Status>(null);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

    // MOCK: cada formulário só confirma na tela. Com o Supabase, chame a Server Action correspondente.
    function fakeSave(section: string, message: string) {
        return (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            setStatus({ section, message });
        };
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
                            <Link className="settings-panel__link" href={`/profile/${encodeURIComponent(viewer.nickname)}?edit=1`}>
                                Editar perfil
                            </Link>
                        </span>
                    </p>
                </div>

                <SettingsCard title="E-mail" description="Usado para entrar e para avisos importantes da conta. Nunca aparece no site.">
                    <form className="settings-panel__form" onSubmit={fakeSave("email", "Enviamos um link de confirmação para o novo e-mail.")}>
                        <TextField label="E-mail" name="email" type="email" defaultValue={viewer.email} autoComplete="email" />
                        <TextField
                            label="Senha atual"
                            name="emailPassword"
                            type="password"
                            autoComplete="current-password"
                            hint="Para sua segurança, confirme a senha antes de trocar o e-mail."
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
                    title="Conta do Hubbe"
                    description="Vincular comprova que o nick é seu e traz a insígnia Verificado e seus dados do Hubbe para o perfil. Não afeta publicações anônimas."
                >
                    <form className="settings-panel__form" onSubmit={fakeSave("hubbe", isHubbeLinked ? "Conta desvinculada." : "Vínculo iniciado. Siga as instruções no hotel.")}>
                        <Button type="submit" variant="secondary" className="settings-panel__submit">
                            {isHubbeLinked ? "Desvincular conta do Hubbe" : "Vincular conta do Hubbe"}
                        </Button>
                        {feedback("hubbe")}
                    </form>
                </SettingsCard>

                <SettingsCard title="Senha">
                    <form className="settings-panel__form" onSubmit={fakeSave("password", "Senha alterada.")}>
                        <TextField label="Senha atual" name="currentPassword" type="password" autoComplete="current-password" />
                        <TextField label="Nova senha" name="newPassword" type="password" autoComplete="new-password" hint="Pelo menos 8 caracteres." />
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
