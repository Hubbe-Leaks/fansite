"use server";

import { revalidatePath } from "next/cache";
import { isLikeStyleUnlocked, LIKE_STYLE_OPTIONS, MAX_PROFILE_IMAGE_SIZE_MB, PROFILE_IMAGE_TYPES } from "@/lib/constants";
import { toSafeWebp } from "@/lib/images";
import { isHexColor } from "@/lib/nickColor";
import { services } from "@/lib/services";
import type { LikeStyle, ProfileImageKind } from "@/types";

export type NickChoice =
    | { kind: "default" }
    | { kind: "custom"; from: string }
    | { kind: "glow"; from: string }
    | { kind: "gradient"; from: string; to: string };

export interface SaveNickResult {
    ok: boolean;
    error?: string;
}

export async function saveNickColor(choice: NickChoice): Promise<SaveNickResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para trocar a cor do nick." };
    }
    if (viewer.role !== "member") {
        return { ok: false, error: "A equipe usa a cor e o selo próprios da equipe." };
    }
    if (choice.kind === "custom" && !viewer.rewards.solidColor) {
        return { ok: false, error: "A cor livre ainda não foi desbloqueada." };
    }
    if (choice.kind === "glow" && !viewer.rewards.glowColor) {
        return { ok: false, error: "O nick brilhante ainda não foi desbloqueado." };
    }
    if (choice.kind === "gradient" && !viewer.rewards.gradientColor) {
        return { ok: false, error: "O nick gradiente ainda não foi desbloqueado." };
    }
    if (choice.kind !== "default" && !isHexColor(choice.from)) {
        return { ok: false, error: "Cor inválida. Use o formato #RRGGBB." };
    }
    if (choice.kind === "gradient" && !isHexColor(choice.to)) {
        return { ok: false, error: "Cor final inválida. Use o formato #RRGGBB." };
    }

    const nickPaint =
        choice.kind === "default" ? null : { from: choice.from.toLowerCase(), to: choice.kind === "gradient" ? choice.to.toLowerCase() : null };
    await services.profiles.updateNickColor(viewer.id, choice.kind, nickPaint);

    revalidatePath("/", "layout");
    return { ok: true };
}

export async function saveLikeStyle(style: LikeStyle): Promise<SaveNickResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para trocar a curtida." };
    }
    if (!LIKE_STYLE_OPTIONS.some((option) => option.value === style)) {
        return { ok: false, error: "Estilo de curtida inválido." };
    }
    const profile = await services.profiles.getByNickname(viewer.nickname);
    if (!isLikeStyleUnlocked(style, profile?.badges.length ?? 0)) {
        return { ok: false, error: "Essa curtida ainda não foi desbloqueada." };
    }
    await services.profiles.updateLikeStyle(viewer.id, style);
    revalidatePath("/", "layout");
    return { ok: true };
}

/** Recompensa suprema: fundo da página e cor dos blocos do perfil. null = volta ao padrão. */
export async function saveProfileTheme(background: string | null, panel: string | null): Promise<SaveNickResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para trocar o tema do perfil." };
    }
    if ((background !== null || panel !== null) && !viewer.rewards.profileBackground) {
        return { ok: false, error: "O tema do perfil é a recompensa suprema: complete a coleção de insígnias para desbloquear." };
    }
    if ((background !== null && !isHexColor(background)) || (panel !== null && !isHexColor(panel))) {
        return { ok: false, error: "Cor inválida. Use o formato #RRGGBB." };
    }
    try {
        await services.profiles.updateProfileTheme(viewer.id, {
            background: background?.toLowerCase() ?? null,
            panel: panel?.toLowerCase() ?? null,
        });
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível salvar o fundo agora." };
    }
    revalidatePath("/profile/[nickname]", "page");
    return { ok: true };
}

/** Salva a ordem dos emblemas do próprio perfil; aceita só ids de emblema válidos, sem repetir. */
export async function saveBadgeOrder(badgeIds: string[]): Promise<SaveNickResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para organizar os emblemas." };
    }
    const ids = Array.isArray(badgeIds) ? badgeIds.map(String) : [];
    if (ids.length > 100 || new Set(ids).size !== ids.length || ids.some((id) => !/^[a-z0-9_-]{1,40}$/.test(id))) {
        return { ok: false, error: "Lista de emblemas inválida." };
    }
    try {
        await services.profiles.updateBadgeOrder(viewer.id, ids);
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível salvar a ordem agora." };
    }
    revalidatePath("/profile/[nickname]", "page");
    return { ok: true };
}

const IMAGE_SIZES: Record<ProfileImageKind, { width: number; height: number; fit: "cover" | "inside" }> = {
    avatar: { width: 320, height: 320, fit: "cover" },
    banner: { width: 1500, height: 500, fit: "cover" },
    background: { width: 1920, height: 1920, fit: "inside" },
};

const IMAGE_KINDS = Object.keys(IMAGE_SIZES) as ProfileImageKind[];

export interface SaveImageResult extends SaveNickResult {
    url?: string | null;
}

/**
 * Recebe a foto, o banner ou a imagem de fundo (só com a recompensa suprema), ajusta o tamanho e converte para WebP.
 * O sharp descarta os metadados (EXIF, localização) por padrão.
 */
export async function saveProfileImage(formData: FormData): Promise<SaveImageResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para trocar a imagem." };
    }
    const kind = formData.get("kind");
    const file = formData.get("image");
    if (!IMAGE_KINDS.includes(kind as ProfileImageKind)) {
        return { ok: false, error: "Tipo de imagem inválido." };
    }
    if (kind === "background" && !viewer.rewards.profileBackground) {
        return { ok: false, error: "A imagem de fundo é da recompensa suprema: complete a coleção de insígnias para desbloquear." };
    }
    if (!(file instanceof File) || file.size === 0) {
        return { ok: false, error: "Escolha uma imagem." };
    }
    if (!PROFILE_IMAGE_TYPES.includes(file.type)) {
        return { ok: false, error: "Use uma imagem JPG, PNG ou WebP." };
    }
    if (file.size > MAX_PROFILE_IMAGE_SIZE_MB * 1024 * 1024) {
        return { ok: false, error: `A imagem passa de ${MAX_PROFILE_IMAGE_SIZE_MB} MB. Escolha uma menor.` };
    }

    let image: Buffer;
    try {
        const size = IMAGE_SIZES[kind as ProfileImageKind];
        image = (await toSafeWebp(Buffer.from(await file.arrayBuffer()), { width: size.width, height: size.height, fit: size.fit })).data;
    } catch {
        return { ok: false, error: "Não conseguimos ler essa imagem. Use um JPG, PNG ou WebP válido." };
    }

    try {
        const url = await services.profiles.updateProfileImage(viewer.id, kind as ProfileImageKind, image);
        revalidatePath("/", "layout");
        return { ok: true, url };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível salvar a imagem agora." };
    }
}

export async function removeProfileImage(kind: ProfileImageKind): Promise<SaveImageResult> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta para remover a imagem." };
    }
    if (!IMAGE_KINDS.includes(kind)) {
        return { ok: false, error: "Tipo de imagem inválido." };
    }
    try {
        await services.profiles.updateProfileImage(viewer.id, kind, null);
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível remover agora." };
    }
    revalidatePath("/", "layout");
    return { ok: true, url: null };
}
