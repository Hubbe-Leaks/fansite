"use server";

import { revalidatePath } from "next/cache";
import { MIN_COMMENT_LENGTH, REJECTION_REASON_LABELS, SUPER_LIKES_ENABLED } from "@/lib/constants";

const MAX_COMMENT_LENGTH = 1000;
import { suspensionMessage } from "@/lib/sanctions";
import { klipyCustomerId, reportGifShare } from "@/lib/klipy";
import { services } from "@/lib/services";
import type { CommentGif, PublicAuthor, RejectionReason } from "@/types";

export interface ActionResult {
    ok: boolean;
    error?: string;
}

async function requireViewer() {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        throw new Error("Entre na sua conta para continuar.");
    }
    return viewer;
}

/** Como requireViewer, mas recusa quem está suspenso (curtir, comentar, repostar e votar). */
async function requireActiveViewer() {
    const viewer = await requireViewer();
    const suspended = suspensionMessage(viewer.suspendedUntil);
    if (suspended) {
        throw new Error(suspended);
    }
    return viewer;
}

async function requireStaff() {
    const viewer = await requireViewer();
    if (viewer.role !== "editor" && viewer.role !== "admin") {
        throw new Error("Apenas a equipe pode fazer isso.");
    }
    return viewer;
}

async function run(task: () => Promise<void>): Promise<ActionResult> {
    try {
        await task();
        return { ok: true };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Algo deu errado. Tente de novo." };
    }
}

export async function togglePostLike(postId: string, liked: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireActiveViewer();
        await services.interactions.togglePostLike(String(postId), Boolean(liked));
    });
}

export interface SuperLikeResult extends ActionResult {
    remaining?: number;
}

/** Super curtida: limite diário e estilo desbloqueado são conferidos aqui e no banco (give_super_like). */
export async function superLikePost(postId: string): Promise<SuperLikeResult> {
    try {
        if (!SUPER_LIKES_ENABLED) {
            throw new Error("As super curtidas estão desativadas no momento.");
        }
        const viewer = await requireViewer();
        if (viewer.likeStyle === "default") {
            throw new Error("Escolha uma curtida personalizada no seu perfil para dar super curtidas.");
        }
        const { remaining } = await services.posts.superLike(postId, viewer);
        return { ok: true, remaining };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Algo deu errado. Tente de novo." };
    }
}

export async function toggleRepost(postId: string, reposted: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireActiveViewer();
        await services.interactions.toggleRepost(String(postId), Boolean(reposted));
        revalidatePath("/", "layout");
    });
}

export async function votePoll(postId: string, optionId: string | null): Promise<ActionResult> {
    return run(async () => {
        await requireActiveViewer();
        await services.interactions.votePoll(String(postId), optionId === null ? null : String(optionId));
    });
}

export async function toggleCommentLike(commentId: string, liked: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireActiveViewer();
        await services.interactions.toggleCommentLike(String(commentId), Boolean(liked));
    });
}

const GIF_MEDIA_URL = /^https:\/\/static[0-9]?\.klipy\.com\/[^\s"'<>]+$/;
const GIF_SLUG = /^[A-Za-z0-9_-]{1,160}$/;

/** Confere o GIF que veio do navegador: links só da CDN do KLIPY, medidas válidas e título curto. */
function parseGif(value: unknown): CommentGif | null {
    if (!value || typeof value !== "object") {
        return null;
    }
    const gif = value as Record<string, unknown>;
    const width = Number(gif.width);
    const height = Number(gif.height);
    const url = String(gif.url ?? "");
    const stillUrl = String(gif.stillUrl ?? "");
    const slug = String(gif.slug ?? "");
    if (!GIF_MEDIA_URL.test(url) || !GIF_MEDIA_URL.test(stillUrl) || !GIF_SLUG.test(slug)) {
        throw new Error("GIF inválido. Escolha outro.");
    }
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 2000 || height > 2000) {
        throw new Error("GIF inválido. Escolha outro.");
    }
    return { slug, url, stillUrl, width, height, title: String(gif.title ?? "").trim().slice(0, 200) };
}

/** Publica o comentário (texto, GIF ou os dois). Se tiver GIF, avisa o KLIPY do envio, como pede a documentação. */
export async function addComment(postId: string, body: string, parentId: string | null, gif?: CommentGif | null, gifQuery?: string): Promise<ActionResult> {
    return run(async () => {
        const viewer = await requireActiveViewer();
        const text = String(body ?? "").trim();
        const attached = parseGif(gif);
        if (text.length === 0 && !attached) {
            throw new Error("Escreva algo ou escolha um GIF antes de enviar.");
        }
        if (text.length > MAX_COMMENT_LENGTH) {
            throw new Error(`Use no máximo ${MAX_COMMENT_LENGTH} caracteres.`);
        }
        await services.interactions.addComment(String(postId), text, parentId ? String(parentId) : null, attached);
        if (attached) {
            await reportGifShare(attached.slug, klipyCustomerId(viewer.id), String(gifQuery ?? ""));
        }
    });
}

export async function reportComment(commentId: string): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        await services.interactions.reportComment(String(commentId));
    });
}

export async function reportPost(postId: string): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        await services.interactions.reportPost(String(postId));
    });
}

/** Apaga a publicação de vez. Só admin (o banco confere de novo e registra no log). */
export async function deletePost(postId: string): Promise<ActionResult> {
    return run(async () => {
        const viewer = await requireViewer();
        if (viewer.role !== "admin") {
            throw new Error("Apenas admins podem apagar publicações.");
        }
        await services.moderation.deletePost(String(postId));
        revalidatePath("/", "layout");
    });
}

/** Mantém a publicação denunciada e arquiva as denúncias dela. */
export async function dismissPostReports(postId: string): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        await services.moderation.dismissPostReports(String(postId));
        revalidatePath("/panel/reports");
    });
}

export async function approveQueueItem(itemId: string, editedBody: string | null = null): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        const body = editedBody === null ? null : String(editedBody).trim();
        if (body !== null && body.length === 0) {
            throw new Error("O texto não pode ficar vazio.");
        }
        await services.moderation.approve(String(itemId), body);
        revalidatePath("/", "layout");
    });
}

export async function rejectQueueItem(itemId: string, reason: RejectionReason): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        if (!(reason in REJECTION_REASON_LABELS)) {
            throw new Error("Motivo inválido.");
        }
        await services.moderation.reject(String(itemId), reason);
        revalidatePath("/panel");
    });
}

/** Desfaz a última decisão (até 10 minutos depois, só quem decidiu). */
export async function undoQueueItem(itemId: string): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        await services.moderation.undo(String(itemId));
        revalidatePath("/", "layout");
    });
}

export async function resolveReport(reportId: string, keepHidden: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        await services.moderation.resolveReport(String(reportId), Boolean(keepHidden));
        revalidatePath("/", "layout");
    });
}

/** Sugestões de contas para marcar com @ enquanto a pessoa digita (só para quem está logado). */
export async function suggestMentions(prefix: string): Promise<PublicAuthor[]> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return [];
    }
    return services.profiles.suggestMentions(String(prefix).slice(0, 20));
}
