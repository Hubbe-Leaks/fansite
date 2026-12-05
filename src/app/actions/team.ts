"use server";

// Tela Equipe: só a conta oficial Leaks concede ou retira acesso ao painel.
// A tela confere aqui e o banco confere de novo (set_member_role), então ninguém contorna pelo navegador.
import { revalidatePath } from "next/cache";
import { services } from "@/lib/services";
import type { TeamMember } from "@/types";

export interface TeamResult {
    ok: boolean;
    error?: string;
}

async function requireOwner() {
    const viewer = await services.auth.getViewer();
    if (!viewer?.isOwner) {
        throw new Error("Só a conta oficial Leaks pode mudar o acesso da equipe.");
    }
    return viewer;
}

/** Busca membros comuns pelo apelido para dar acesso. */
export async function searchMembers(query: string): Promise<{ ok: boolean; results?: TeamMember[]; error?: string }> {
    try {
        await requireOwner();
        return { ok: true, results: await services.team.search(String(query).slice(0, 40)) };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível buscar agora." };
    }
}

/** `grant` = admin (aprova e reprova publicações); senão volta a membro comum. */
export async function setTeamAccess(profileId: string, grant: boolean): Promise<TeamResult> {
    try {
        const owner = await requireOwner();
        if (profileId === owner.id) {
            throw new Error("O acesso da conta oficial não pode ser alterado.");
        }
        await services.team.setRole(profileId, grant ? "admin" : "member");
        revalidatePath("/panel", "layout");
        return { ok: true };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível mudar o acesso agora." };
    }
}
