"use server";

// Interações da comunidade. Cada função valida a sessão; no Supabase, a RLS e os triggers do banco
// conferem de novo (a contagem de insígnias/recompensas acontece lá, nunca no navegador).
import { revalidatePath } from "next/cache";
import { MIN_COMMENT_LENGTH, REJECTION_REASON_LABELS, SUPER_LIKES_ENABLED } from "@/lib/constants";

const MAX_COMMENT_LENGTH = 1000;
import { services } from "@/lib/services";
import type { RejectionReason } from "@/types";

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
        await requireViewer();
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
        await requireViewer();
        await services.interactions.toggleRepost(String(postId), Boolean(reposted));
        revalidatePath("/", "layout");
    });
}

export async function votePoll(postId: string, optionId: string | null): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        await services.interactions.votePoll(String(postId), optionId === null ? null : String(optionId));
    });
}

export async function toggleCommentLike(commentId: string, liked: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        await services.interactions.toggleCommentLike(String(commentId), Boolean(liked));
    });
}

export async function addComment(postId: string, body: string, parentId: string | null): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        const text = String(body ?? "").trim();
        if (text.length === 0) {
            throw new Error("Escreva algo antes de enviar.");
        }
        if (text.length > MAX_COMMENT_LENGTH) {
            throw new Error(`Use no máximo ${MAX_COMMENT_LENGTH} caracteres.`);
        }
        // Comentários com menos de MIN_COMMENT_LENGTH caracteres são aceitos, mas não contam para insígnias (regra no banco).
        await services.interactions.addComment(String(postId), text, parentId ? String(parentId) : null);
    });
}

export async function reportComment(commentId: string): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        // 3 denúncias escondem o comentário (trigger no banco).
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
        // keepHidden = remover o comentário de vez; senão, ele volta a aparecer.
        await services.moderation.resolveReport(String(reportId), Boolean(keepHidden));
        revalidatePath("/", "layout");
    });
}
