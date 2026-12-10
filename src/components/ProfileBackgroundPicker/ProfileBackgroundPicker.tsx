"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { saveProfileTheme } from "@/app/actions/profile";
import { Button } from "@/components/Button/Button";
import { ColorField } from "@/components/ColorField/ColorField";
import { Icon } from "@/components/Icon/Icon";
import { PROFILE_BACKGROUND_REWARD } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { applyProfileTheme } from "@/lib/profileTheme";
import "./profile-background-picker.css";

interface ProfileBackgroundPickerProps {
    isUnlocked: boolean;
    /** Cores salvas (null = padrão). */
    background: string | null;
    panel: string | null;
    badgeCount: number;
    totalBadges: number;
}

/** Aplica a prévia na página de perfil (só na tela da pessoa, até salvar). */
function preview(background: string | null, panel: string | null) {
    const page = document.querySelector<HTMLElement>(".profile");
    if (page) {
        applyProfileTheme(page, background, panel);
    }
}

interface ColorRowProps {
    legend: string;
    hint: string;
    value: string | null;
    /** Cor mostrada no círculo enquanto nada foi escolhido (o padrão do tema). */
    fallback: string;
    defaultLabel: string;
    onChange: (color: string | null) => void;
}

/** Uma cor do tema: o mesmo seletor circular da cor do nick + "Voltar ao padrão" quando há cor escolhida. */
function ColorRow({ legend, hint, value, fallback, defaultLabel, onChange }: ColorRowProps) {
    const uid = useId();
    return (
        <fieldset className="bg-picker__group">
            <legend className="bg-picker__legend">{legend}</legend>
            <p className="bg-picker__hint">{hint}</p>
            <div className="bg-picker__row">
                <ColorField id={`${uid}-color`} label="Escolher cor" value={value ?? fallback} valueLabel={value ? undefined : defaultLabel} onChange={onChange} />
                {value && (
                    <Button variant="tertiary" size="small" onClick={() => onChange(null)}>
                        Voltar ao padrão
                    </Button>
                )}
            </div>
        </fieldset>
    );
}

/**
 * Recompensa suprema: tema do perfil, como o da Steam. Fundo da página (a grade do hotel continua por cima)
 * e cor dos blocos (o texto, os links e as bordas se ajustam para manter o contraste).
 */
export function ProfileBackgroundPicker({ isUnlocked, background: savedBackground, panel: savedPanel, badgeCount, totalBadges }: ProfileBackgroundPickerProps) {
    const [background, setBackground] = useState<string | null>(savedBackground);
    const [panel, setPanel] = useState<string | null>(savedPanel);
    const [status, setStatus] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
    const [isSaving, startSaving] = useTransition();
    const isDirty = background !== savedBackground || panel !== savedPanel;

    // Ao fechar o painel sem salvar, a página volta ao tema salvo.
    useEffect(() => () => preview(savedBackground, savedPanel), [savedBackground, savedPanel]);

    if (!isUnlocked) {
        return (
            <div className="bg-picker__locked">
                <Icon name="lock" size={20} className="bg-picker__locked-icon" />
                <p className="bg-picker__locked-text">
                    <strong>Recompensa suprema.</strong> Para mudar o fundo e a cor dos blocos do seu perfil, {PROFILE_BACKGROUND_REWARD.requirement}.
                    Você tem <strong>{formatNumber(badgeCount)} de {formatNumber(totalBadges)}</strong>.
                </p>
            </div>
        );
    }

    function change(nextBackground: string | null, nextPanel: string | null) {
        setBackground(nextBackground);
        setPanel(nextPanel);
        setStatus(null);
        preview(nextBackground, nextPanel);
    }

    function save() {
        startSaving(async () => {
            const result = await saveProfileTheme(background, panel);
            setStatus(result.ok ? { kind: "ok", message: "Tema do perfil salvo!" } : { kind: "error", message: result.error ?? "Não foi possível salvar." });
        });
    }

    return (
        <div className="bg-picker">
            <ColorRow
                legend="Fundo da página"
                hint="A grade do hotel continua por cima da cor."
                value={background}
                fallback="#103b5d"
                defaultLabel="Padrão (parede do hotel)"
                onChange={(color) => change(color, panel)}
            />
            <ColorRow
                legend="Cor dos blocos"
                hint="Os cards do perfil. O texto e os links ficam pretos ou claros sozinhos para continuar legíveis."
                value={panel}
                fallback="#1b1030"
                defaultLabel="Padrão do tema (branco ou preto)"
                onChange={(color) => change(background, color)}
            />

            <div className="bg-picker__actions">
                <Button variant="primary" size="small" onClick={save} isLoading={isSaving} isDisabled={!isDirty}>
                    Salvar tema
                </Button>
                {isDirty && (
                    <Button variant="tertiary" size="small" onClick={() => change(savedBackground, savedPanel)}>
                        Desfazer
                    </Button>
                )}
            </div>
            <p className={status?.kind === "error" ? "bg-picker__status bg-picker__status--error" : "bg-picker__status"} role="status">
                {status?.message}
            </p>
        </div>
    );
}
