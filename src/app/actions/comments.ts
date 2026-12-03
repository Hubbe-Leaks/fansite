"use server";

// Carrega os comentários de um post sob demanda (ao expandir a conversa no feed).
import { services } from "@/lib/services";
import type { Comment } from "@/types";

export async function fetchComments(postId: string): Promise<Comment[]> {
    return services.posts.listComments(postId);
}
