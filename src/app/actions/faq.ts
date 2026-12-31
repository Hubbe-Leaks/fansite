"use server";

import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { FAQ_ITEMS } from "@/lib/faq";
import { services } from "@/lib/services";

const VISITOR_COOKIE = "leaks_visitor";

/**
 * Registra se a resposta da FAQ foi útil. Quem está logado vota pela conta; visitante, por um cookie anônimo.
 * No banco fica só um hash (nunca o id da conta nem o cookie), então o voto não identifica ninguém.
 */
export async function sendFaqFeedback(faqId: string, helpful: boolean): Promise<{ ok: boolean; error?: string }> {
    if (!FAQ_ITEMS.some((item) => item.id === faqId) || typeof helpful !== "boolean") {
        return { ok: false, error: "Pergunta não encontrada." };
    }
    try {
        const viewer = await services.auth.getViewer();
        let voter = viewer ? `user:${viewer.id}` : null;
        if (!voter) {
            const store = await cookies();
            let visitor = store.get(VISITOR_COOKIE)?.value;
            if (!visitor || !/^[0-9a-f-]{36}$/.test(visitor)) {
                visitor = randomUUID();
                store.set(VISITOR_COOKIE, visitor, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
            }
            voter = `visitor:${visitor}`;
        }
        await services.faq.sendFeedback(faqId, helpful, createHash("sha256").update(voter).digest("hex"));
        return { ok: true };
    } catch (failure) {
        return { ok: false, error: failure instanceof Error ? failure.message : "Não foi possível enviar sua resposta agora." };
    }
}
