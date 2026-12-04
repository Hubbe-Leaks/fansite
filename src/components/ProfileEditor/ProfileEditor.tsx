"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { LikeStylePicker } from "@/components/LikeStylePicker/LikeStylePicker";
import { NickColorPicker } from "@/components/NickColorPicker/NickColorPicker";
import { ProfileImageField } from "@/components/ProfileImageField/ProfileImageField";
import { SettingsCard } from "@/components/SettingsCard/SettingsCard";
import { SUPER_LIKES_ENABLED, SUPER_LIKES_PER_DAY } from "@/lib/constants";
import type { LikeStyle, Viewer } from "@/types";
import "./profile-editor.css";

interface ProfileEditorProps {
    viewer: Viewer;
    bannerUrl: string | null;
    likeStyle: LikeStyle;
    badgeCount: number;
    /** Abre já expandido (link "Editar perfil" vindo das Configurações: ?edit=1). */
    initialOpen?: boolean;
}

/**
 * Personalização do perfil, visível só para o dono: foto, banner, cor do nick e curtida.
 * Dados da conta (e-mail, senha) ficam em Configurações.
 */
export function ProfileEditor({ viewer, bannerUrl, likeStyle, badgeCount, initialOpen = false }: ProfileEditorProps) {
    const panelId = useId();
    const titleRef = useRef<HTMLHeadingElement>(null);
    const [isOpen, setIsOpen] = useState(initialOpen);

    function toggle() {
        const next = !isOpen;
        setIsOpen(next);
        // Ao abrir, leva o foco ao título do painel para quem navega por teclado/leitor de tela.
        if (next) {
            requestAnimationFrame(() => titleRef.current?.focus());
        }
    }

    return (
        <div className="profile-editor">
            <div className="profile-editor__toolbar">
                <Button
                    variant="secondary"
                    size="small"
                    icon={<Icon name={isOpen ? "close" : "edit"} size={18} />}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={toggle}
                >
                    {isOpen ? "Fechar edição" : "Editar perfil"}
                </Button>
                <Button href="/settings" variant="tertiary" size="small">
                    Configurações da conta
                </Button>
            </div>

            <div id={panelId} className="profile-editor__panel" hidden={!isOpen}>
                <h2 ref={titleRef} className="profile-editor__title" tabIndex={-1}>
                    Editar perfil
                </h2>

                <SettingsCard title="Foto de perfil" description="Aparece no seu perfil, nas publicações e nos comentários." headingLevel="h3">
                    <ProfileImageField
                        kind="avatar"
                        currentUrl={viewer.avatarUrl}
                        nickname={viewer.nickname}
                        nickColor={viewer.nickColor}
                        nickPaint={viewer.nickPaint}
                    />
                </SettingsCard>

                <SettingsCard title="Banner" description="A imagem larga no topo do seu perfil." headingLevel="h3">
                    <ProfileImageField
                        kind="banner"
                        currentUrl={bannerUrl}
                        nickname={viewer.nickname}
                        nickColor={viewer.nickColor}
                        nickPaint={viewer.nickPaint}
                    />
                </SettingsCard>

                <SettingsCard
                    title="Cor do nick"
                    description="Desbloqueie participando e escolha a cor que quiser. O tom é ajustado para ficar legível nos dois temas."
                    headingLevel="h3"
                >
                    <NickColorPicker viewer={viewer} />
                </SettingsCard>

                {/* Super curtidas desligadas por enquanto (SUPER_LIKES_ENABLED). */}
                {SUPER_LIKES_ENABLED && (
                    <SettingsCard
                        title="Curtida personalizada"
                        description={`O estilo das suas super curtidas: o coração ganha a cor dele e solta uma explosão. Você tem ${SUPER_LIKES_PER_DAY} por dia; curtidas normais continuam livres.`}
                        headingLevel="h3"
                    >
                        <LikeStylePicker current={likeStyle} badgeCount={badgeCount} />
                    </SettingsCard>
                )}
            </div>
        </div>
    );
}
