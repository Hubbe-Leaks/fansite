"use client";

import { useEffect, useId, useRef, useState, useTransition, type ChangeEvent } from "react";
import { removeProfileImage, saveProfileImage } from "@/app/actions/profile";
import { Avatar } from "@/components/Avatar/Avatar";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { MAX_PROFILE_IMAGE_SIZE_MB, PROFILE_IMAGE_TYPES } from "@/lib/constants";
import type { NickColor, NickPaint, ProfileImageKind } from "@/types";
import "./profile-image-field.css";

interface ProfileImageFieldProps {
    kind: ProfileImageKind;
    currentUrl: string | null;
    /** Para a prévia da foto sem imagem (inicial na cor do nick). */
    nickname: string;
    nickColor: NickColor;
    nickPaint: NickPaint | null;
}

const COPY: Record<ProfileImageKind, { noun: string; choose: string; hint: string }> = {
    avatar: { noun: "foto", choose: "Escolher foto", hint: `JPG, PNG ou WebP até ${MAX_PROFILE_IMAGE_SIZE_MB} MB. Recortamos em quadrado.` },
    banner: { noun: "banner", choose: "Escolher banner", hint: `JPG, PNG ou WebP até ${MAX_PROFILE_IMAGE_SIZE_MB} MB. Use uma imagem larga: recortamos em 3:1.` },
};

type Status = { kind: "ok" | "error"; message: string } | null;

/**
 * Envio da foto de perfil ou do banner, livre para todas as contas.
 * Fluxo: escolher → ver a prévia → salvar ou cancelar (nada muda até salvar).
 */
export function ProfileImageField({ kind, currentUrl, nickname, nickColor, nickPaint }: ProfileImageFieldProps) {
    const uid = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const [savedUrl, setSavedUrl] = useState(currentUrl);
    const [pending, setPending] = useState<{ file: File; previewUrl: string } | null>(null);
    const [status, setStatus] = useState<Status>(null);
    const [isSaving, startSaving] = useTransition();
    const copy = COPY[kind];
    const shownUrl = pending?.previewUrl ?? savedUrl;

    // Libera a prévia local quando ela deixa de ser usada.
    useEffect(() => {
        return () => {
            if (pending) {
                URL.revokeObjectURL(pending.previewUrl);
            }
        };
    }, [pending]);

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
        setStatus({ kind: "ok", message: `Prévia pronta. Salve para trocar o ${copy.noun}.` });
        setPending({ file, previewUrl: URL.createObjectURL(file) });
    }

    function save() {
        if (!pending) {
            return;
        }
        const data = new FormData();
        data.set("kind", kind);
        data.set("image", pending.file);
        setStatus(null);
        startSaving(async () => {
            const result = await saveProfileImage(data);
            if (result.ok) {
                setSavedUrl(result.url ?? null);
                setPending(null);
                setStatus({ kind: "ok", message: kind === "avatar" ? "Foto salva! Ela já aparece no site." : "Banner salvo!" });
            } else {
                setStatus({ kind: "error", message: result.error ?? "Não foi possível salvar." });
            }
        });
    }

    function cancel() {
        setPending(null);
        setStatus(null);
    }

    function remove() {
        setStatus(null);
        startSaving(async () => {
            const result = await removeProfileImage(kind);
            if (result.ok) {
                setSavedUrl(null);
                setStatus({ kind: "ok", message: kind === "avatar" ? "Foto removida." : "Banner removido." });
            } else {
                setStatus({ kind: "error", message: result.error ?? "Não foi possível remover." });
            }
        });
    }

    return (
        <div className={`image-field image-field--${kind}`}>
            {kind === "avatar" ? (
                <Avatar nickname={nickname} color={nickColor} paint={nickPaint} imageUrl={shownUrl} size="large" />
            ) : (
                <div className="image-field__banner">
                    {shownUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- prévia local ou WebP já otimizado
                        <img className="image-field__banner-image" src={shownUrl} width={1500} height={500} alt="" decoding="async" />
                    ) : (
                        <span className="image-field__banner-empty">
                            <Icon name="image" size={20} />
                            Sem banner
                        </span>
                    )}
                </div>
            )}

            <div className="image-field__body">
                <input
                    ref={inputRef}
                    id={`${uid}-file`}
                    className="visually-hidden"
                    type="file"
                    accept={PROFILE_IMAGE_TYPES.join(",")}
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={onChoose}
                />
                <p className="image-field__hint">{copy.hint}</p>
                <div className="image-field__actions">
                    {pending ? (
                        <>
                            <Button variant="primary" size="small" onClick={save} isLoading={isSaving}>
                                Salvar {copy.noun}
                            </Button>
                            <Button variant="tertiary" size="small" onClick={cancel} isDisabled={isSaving}>
                                Cancelar
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button variant="secondary" size="small" icon={<Icon name="image" size={18} />} onClick={() => inputRef.current?.click()}>
                                {savedUrl ? (kind === "avatar" ? "Trocar foto" : "Trocar banner") : copy.choose}
                            </Button>
                            {savedUrl && (
                                <Button variant="tertiary" size="small" onClick={remove} isLoading={isSaving}>
                                    Remover {copy.noun}
                                </Button>
                            )}
                        </>
                    )}
                </div>
                <p className={`image-field__status${status?.kind === "error" ? " image-field__status--error" : ""}`} role="status">
                    {status?.message}
                </p>
            </div>
        </div>
    );
}
