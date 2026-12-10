"use server";

import { services } from "@/lib/services";
import type { Comment } from "@/types";

export async function fetchComments(postId: string): Promise<Comment[]> {
    return services.posts.listComments(postId);
}
