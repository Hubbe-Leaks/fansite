"use server";

// Interações da comunidade (MOCK). Cada função já valida a sessão como o backend real fará;
// a contagem de insígnias/recompensas acontece no banco (triggers), nunca no navegador.
import { MIN_COMMENT_LENGTH } from "@/lib/constants";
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
        // TODO(supabase): upsert/delete em `likes` + atualizar `post_last_like` (regra dos 10 minutos no banco).
        void postId;
        void liked;
    });
}

export interface SuperLikeResult extends ActionResult {
    remaining?: number;
}

/** Super curtida: limite diário e estilo desbloqueado são conferidos aqui e no banco (give_super_like). */
export async function superLikePost(postId: string): Promise<SuperLikeResult> {
    try {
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

export async function toggleCommentLike(commentId: string, liked: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        void commentId;
        void liked;
    });
}

export async function addComment(postId: string, body: string, parentId: string | null): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        if (body.trim().length === 0) {
            throw new Error("Escreva algo antes de enviar.");
        }
        // Comentários com menos de MIN_COMMENT_LENGTH caracteres são aceitos, mas não contam para insígnias.
        void MIN_COMMENT_LENGTH;
        void postId;
        void parentId;
    });
}

export async function reportComment(commentId: string): Promise<ActionResult> {
    return run(async () => {
        await requireViewer();
        // TODO(supabase): insert em `comment_reports`; 3 denúncias escondem o comentário (trigger).
        void commentId;
    });
}

export async function approveQueueItem(itemId: string, withEdits: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        void itemId;
        void withEdits;
    });
}

export async function rejectQueueItem(itemId: string, reason: RejectionReason): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        void itemId;
        void reason;
    });
}

export async function resolveReport(reportId: string, keepHidden: boolean): Promise<ActionResult> {
    return run(async () => {
        await requireStaff();
        void reportId;
        void keepHidden;
    });
}
