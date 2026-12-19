"use client";

import { useEffect, useId, useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { removeProfileImage, saveProfileImage } from "@/app/actions/profile";
import { Icon } from "@/components/Icon/Icon";
import { MAX_PROFILE_IMAGE_SIZE_MB, PROFILE_IMAGE_TYPES } from "@/lib/constants";
import { PROFILE_IMAGE_SPECS, profileImageNote, profileImageSpecLine, readImageSize } from "@/lib/profileImages";
import type { ProfileImageKind } from "@/types";
import "./editable-image.css";

interface EditableImageProps {
    kind: ProfileImageKind;
    hasImage: boolean;
    children: ReactNode;
}

const COPY: Record<ProfileImageKind, { change: string; remove: string; saved: string; removed: string }> = {
    avatar: { change: "Trocar foto", remove: "Remover foto", saved: "Foto salva!", removed: "Foto removida." },
    banner: { change: "Trocar banner", remove: "Remover banner", saved: "Banner salvo!", removed: "Banner removido." },
    background: { change: "Trocar imagem de fundo", remove: "Remover imagem de fundo", saved: "Imagem de fundo salva!", removed: "Imagem de fundo removida." },
};

type Status = { kind: "ok" | "warning" | "error"; message: string } | null;

/**
 * Foto ou banner editável direto no perfil (só para a dona da conta).
 * Hover/foco: a imagem escurece e aparece "Trocar" com o formato, o tamanho ideal e o limite em MB.
 * Clicar abre o seletor do computador e a imagem já é salva; se ela for pequena ou de outro formato, avisa depois.
 */
export function EditableImage({ kind, hasImage, children }: EditableImageProps) {
    const uid = useId();
    const copy = COPY[kind];
    const [isActive, setIsActive] = useState(false);
    const [isKeyboardFocus, setIsKeyboardFocus] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [status, setStatus] = useState<Status>(null);
    const [isSaving, startSaving] = useTransition();

    useEffect(() => {
        return () => {
            if (preview) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    function onChoose(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = "";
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
        setPreview(URL.createObjectURL(file));
        setStatus(null);
        const data = new FormData();
        data.set("kind", kind);
        data.set("image", file);
        startSaving(async () => {
            const [result, size] = await Promise.all([saveProfileImage(data), readImageSize(file)]);
            if (result.ok) {
                const note = profileImageNote(kind, size);
                setStatus(note ? { kind: "warning", message: `${copy.saved} ${note}` } : { kind: "ok", message: copy.saved });
            } else {
                setPreview(null);
                setStatus({ kind: "error", message: result.error ?? "Não foi possível salvar." });
            }
        });
    }

    function remove() {
        setStatus(null);
        startSaving(async () => {
            const result = await removeProfileImage(kind);
            setPreview(null);
            setStatus(result.ok ? { kind: "ok", message: copy.removed } : { kind: "error", message: result.error ?? "Não foi possível remover." });
        });
    }

    const overlayClass = ["editable-image__overlay", `editable-image__overlay--${kind}`, (isActive || isSaving) && "editable-image__overlay--visible", isKeyboardFocus && "editable-image__overlay--focus"]
        .filter(Boolean)
        .join(" ");

    return (
        <div
            className={`editable-image editable-image--${kind}`}
            onMouseEnter={() => setIsActive(true)}
            onMouseLeave={() => setIsActive(false)}
            onFocus={() => setIsActive(true)}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setIsActive(false);
                }
            }}
        >
            {children}
            {preview && (
                // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) enquanto salva
                <img className={`editable-image__preview editable-image__preview--${kind}`} src={preview} alt="" />
            )}

            <label className={overlayClass} htmlFor={`${uid}-file`}>
                <span className="editable-image__chip">
                    {isSaving ? <span className="editable-image__spinner" aria-hidden="true" /> : <Icon name="image" size={20} />}
                    <span className={kind === "avatar" ? "editable-image__text editable-image__text--compact" : "editable-image__text"}>
                        {isSaving ? "Salvando…" : copy.change}
                    </span>
                </span>
                {!isSaving && (
                    <span className={`editable-image__specs editable-image__specs--${kind}`} aria-hidden="true">
                        <span className="editable-image__specs-line">{profileImageSpecLine(kind)}</span>
                        <span className="editable-image__specs-tip">{PROFILE_IMAGE_SPECS[kind].tip}</span>
                    </span>
                )}
            </label>
            <input
                id={`${uid}-file`}
                className="visually-hidden"
                type="file"
                accept={PROFILE_IMAGE_TYPES.join(",")}
                onChange={onChoose}
                onFocus={(event) => setIsKeyboardFocus(event.currentTarget.matches(":focus-visible"))}
                onBlur={() => setIsKeyboardFocus(false)}
                disabled={isSaving}
                aria-label={`${copy.change}: JPG, PNG ou WebP. ${profileImageSpecLine(kind)}. ${PROFILE_IMAGE_SPECS[kind].tip}`}
            />

            {hasImage && !preview && (
                <button
                    type="button"
                    className={`editable-image__remove editable-image__remove--${kind}${isActive ? " editable-image__remove--visible" : ""}`}
                    onClick={remove}
                    disabled={isSaving}
                    aria-label={copy.remove}
                    data-tooltip={copy.remove}
                >
                    <Icon name="trash" size={16} />
                </button>
            )}

            <span className={status?.kind && status.kind !== "ok" ? `editable-image__status editable-image__status--${status.kind}` : "editable-image__status"} role="status">
                {status?.message}
            </span>
        </div>
    );
}
