"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { removeProfileImage, saveProfileImage, saveProfileTheme } from "@/app/actions/profile";
import { Button } from "@/components/Button/Button";
import { ColorField } from "@/components/ColorField/ColorField";
import { Icon } from "@/components/Icon/Icon";
import { MAX_PROFILE_IMAGE_SIZE_MB, PROFILE_BACKGROUND_REWARD, PROFILE_IMAGE_TYPES } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { PROFILE_IMAGE_SPECS, profileImageNote, profileImageSpecLine, readImageSize } from "@/lib/profileImages";
import { applyProfileTheme } from "@/lib/profileTheme";
import "./profile-background-picker.css";

interface ProfileBackgroundPickerProps {
    isUnlocked: boolean;
    background: string | null;
    panel: string | null;
    backgroundImage: string | null;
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

/** Mostra (ou tira) a imagem de fundo na página aberta, sem esperar o recarregamento. */
function previewImage(url: string | null) {
    const page = document.querySelector<HTMLElement>(".profile");
    if (page) {
        if (url) {
            page.style.setProperty("--profile-bg-image", `url("${url}")`);
        } else {
            page.style.removeProperty("--profile-bg-image");
        }
    }
}

interface BackgroundImageRowProps {
    imageUrl: string | null;
    onChange: (url: string | null) => void;
}

/**
 * Imagem de fundo da página (recompensa suprema): escolher no computador salva na hora; dá para trocar ou remover.
 * A imagem é convertida para WebP no servidor, sem metadados, como a foto e o banner.
 */
function BackgroundImageRow({ imageUrl, onChange }: BackgroundImageRowProps) {
    const uid = useId();
    const router = useRouter();
    const inputRef = useRef<HTMLInputElement>(null);
    const [status, setStatus] = useState<{ kind: "ok" | "warning" | "error"; message: string } | null>(null);
    const [isWorking, startWorking] = useTransition();

    function upload(file: File | undefined) {
        if (!file) {
            return;
        }
        if (!PROFILE_IMAGE_TYPES.includes(file.type)) {
            setStatus({ kind: "error", message: "Use uma imagem JPG, PNG ou WebP." });
            return;
        }
        if (file.size > MAX_PROFILE_IMAGE_SIZE_MB * 1024 * 1024) {
            setStatus({ kind: "error", message: `A imagem passa de ${MAX_PROFILE_IMAGE_SIZE_MB} MB. Escolha uma menor.` });
            return;
        }
        const data = new FormData();
        data.set("kind", "background");
        data.set("image", file);
        setStatus(null);
        startWorking(async () => {
            const [result, size] = await Promise.all([saveProfileImage(data), readImageSize(file)]);
            if (!result.ok) {
                setStatus({ kind: "error", message: result.error ?? "Não foi possível salvar a imagem." });
                return;
            }
            onChange(result.url ?? null);
            previewImage(result.url ?? null);
            const note = profileImageNote("background", size);
            setStatus(note ? { kind: "warning", message: `Imagem de fundo salva! ${note}` } : { kind: "ok", message: "Imagem de fundo salva!" });
            router.refresh();
        });
    }

    function remove() {
        setStatus(null);
        startWorking(async () => {
            const result = await removeProfileImage("background");
            if (!result.ok) {
                setStatus({ kind: "error", message: result.error ?? "Não foi possível remover agora." });
                return;
            }
            onChange(null);
            previewImage(null);
            setStatus({ kind: "ok", message: "Imagem de fundo removida." });
            router.refresh();
        });
    }

    return (
        <fieldset className="bg-picker__group" aria-busy={isWorking || undefined}>
            <legend className="bg-picker__legend">Imagem de fundo</legend>
            <p id={`${uid}-hint`} className="bg-picker__hint">
                Cobre toda a página do perfil. JPG, PNG ou WebP: {profileImageSpecLine("background")}. {PROFILE_IMAGE_SPECS.background.tip} Os
                blocos continuam com a cor escolhida abaixo.
            </p>
            {imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- prévia pequena do arquivo já otimizado em WebP
                <img className="bg-picker__preview" src={imageUrl} width={240} height={135} alt="Prévia da imagem de fundo atual" decoding="async" />
            )}
            <div className="bg-picker__row">
                <input
                    ref={inputRef}
                    id={`${uid}-file`}
                    className="visually-hidden"
                    type="file"
                    accept={PROFILE_IMAGE_TYPES.join(",")}
                    aria-describedby={`${uid}-hint`}
                    onChange={(event) => {
                        upload(event.target.files?.[0]);
                        event.target.value = "";
                    }}
                />
                <Button variant="secondary" size="small" onClick={() => inputRef.current?.click()} isLoading={isWorking} icon={<Icon name="image" size={16} />}>
                    {imageUrl ? "Trocar imagem" : "Escolher imagem"}
                </Button>
                {imageUrl && (
                    <Button variant="tertiary" size="small" onClick={remove} isDisabled={isWorking}>
                        Remover imagem
                    </Button>
                )}
            </div>
            <p className={status?.kind && status.kind !== "ok" ? `bg-picker__status bg-picker__status--${status.kind}` : "bg-picker__status"} role="status">
                {status?.message}
            </p>
        </fieldset>
    );
}

/**
 * Recompensa suprema: tema do perfil, como o da Steam. Fundo da página com imagem ou cor sólida
 * e cor dos blocos (o texto, os links e as bordas se ajustam para manter o contraste).
 */
export function ProfileBackgroundPicker({ isUnlocked, background: savedBackground, panel: savedPanel, backgroundImage, badgeCount, totalBadges }: ProfileBackgroundPickerProps) {
    const [imageUrl, setImageUrl] = useState<string | null>(backgroundImage);
    const [background, setBackground] = useState<string | null>(savedBackground);
    const [panel, setPanel] = useState<string | null>(savedPanel);
    const [status, setStatus] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
    const [isSaving, startSaving] = useTransition();
    const isDirty = background !== savedBackground || panel !== savedPanel;

    useEffect(() => () => preview(savedBackground, savedPanel), [savedBackground, savedPanel]);

    if (!isUnlocked) {
        return (
            <div className="bg-picker__locked">
                <Icon name="lock" size={20} className="bg-picker__locked-icon" />
                <p className="bg-picker__locked-text">
                    <strong>Recompensa suprema.</strong> Para pôr uma imagem ou cor de fundo e mudar a cor dos blocos do seu perfil, {PROFILE_BACKGROUND_REWARD.requirement}.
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
            <BackgroundImageRow imageUrl={imageUrl} onChange={setImageUrl} />
            <ColorRow
                legend="Cor de fundo"
                hint={imageUrl ? "Aparece enquanto a imagem carrega e nas bordas, se a imagem não cobrir tudo." : "Cor sólida no fundo de toda a página do perfil."}
                value={background}
                fallback="#103b5d"
                defaultLabel="Padrão do site"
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
