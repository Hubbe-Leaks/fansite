"use server";

import { revalidatePath } from "next/cache";
import { services } from "@/lib/services";
import type { AppNotification } from "@/types";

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

/** Carrega os avisos ao abrir o painel do sino (não pesa nas outras páginas). */
export async function fetchNotifications(): Promise<{ items: AppNotification[]; unread: number }> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { items: [], unread: 0 };
    }
    // Sem página de avisos: o painel do sino mostra tudo (até 50, com rolagem).
    const [items, unread] = await Promise.all([services.notifications.list(50), services.notifications.unreadCount()]);
    return { items, unread };
}

export async function markNotificationRead(id: string): Promise<void> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return;
    }
    await services.notifications.markRead(String(id));
    revalidatePath("/", "layout");
}

export async function clearReadNotifications(): Promise<{ ok: boolean; error?: string }> {
    const viewer = await services.auth.getViewer();
    if (!viewer) {
        return { ok: false, error: "Entre na sua conta." };
    }
    try {
        await services.notifications.clearRead();
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível limpar agora." };
    }
    return { ok: true };
}
