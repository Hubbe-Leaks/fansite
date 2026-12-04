"use server";

import { revalidatePath } from "next/cache";
import { services } from "@/lib/services";

/** Marca os avisos como lidos (chamado ao abrir a página de avisos). */
export async function markNotificationsRead(): Promise<void> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return;
    }
    await services.notifications.markAllRead();
    // Atualiza o contador do sino em todas as páginas.
    revalidatePath("/", "layout");
}
