"use server";

import { revalidatePath } from "next/cache";
import { SANCTION_REASON_LABELS, SANCTION_TYPE_LABELS } from "@/lib/constants";
import { services } from "@/lib/services";
import type { SanctionMember, SanctionReason, SanctionType } from "@/types";

export interface SanctionFormState {
    ok?: boolean;
    message?: string;
    error?: string;
    fieldErrors?: Partial<Record<"choice" | "reason" | "details" | "confirm", string>>;
}

const TYPES = Object.keys(SANCTION_TYPE_LABELS) as SanctionType[];
const REASONS = Object.keys(SANCTION_REASON_LABELS) as SanctionReason[];

/** Confere se quem chamou é da equipe; devolve a pessoa ou lança erro com mensagem amigável. */
async function requireStaffViewer() {
    const viewer = await services.auth.getViewer();
    if (!viewer || (viewer.role !== "editor" && viewer.role !== "admin")) {
        throw new Error("Só a equipe pode mexer em punições.");
    }
    return viewer;
}

/**
 * Lê o formulário de punição ("choice" vem como notice, warning, suspension-3, suspension-7 ou ban), valida e aplica.
 * Banimento exige a caixa de confirmação marcada. O banco confere de novo as permissões.
 */
export async function applySanction(_state: SanctionFormState, formData: FormData): Promise<SanctionFormState> {
    try {
        await requireStaffViewer();
        const userId = String(formData.get("userId") ?? "");
        const choice = String(formData.get("choice") ?? "");
        const reason = String(formData.get("reason") ?? "") as SanctionReason;
        const details = String(formData.get("details") ?? "").trim();
        const [rawType, rawDays] = choice.split("-");
        const type = rawType as SanctionType;
        const days = rawDays ? Number(rawDays) : null;
        const fieldErrors: SanctionFormState["fieldErrors"] = {};

        if (!TYPES.includes(type) || (type === "suspension" && days !== 3 && days !== 7)) {
            fieldErrors.choice = "Escolha o tipo de punição.";
        }
        if (!REASONS.includes(reason)) {
            fieldErrors.reason = "Escolha o motivo.";
        }
        if (reason === "other" && !details) {
            fieldErrors.details = "Descreva o motivo quando escolher “Outro”.";
        } else if (details.length > 500) {
            fieldErrors.details = "Use no máximo 500 caracteres.";
        }
        if (type === "ban" && formData.get("confirm") !== "on") {
            fieldErrors.confirm = "Confirme que quer banir esta conta.";
        }
        if (Object.keys(fieldErrors).length > 0) {
            return { fieldErrors };
        }

        await services.sanctions.apply({ userId, type, reason, details, days });
        revalidatePath("/panel/sanctions");
        revalidatePath("/panel/log");
        const applied: Record<SanctionType, string> = {
            notice: "Aviso aplicado",
            warning: "Advertência aplicada",
            suspension: `Suspensão de ${days} dias aplicada`,
            ban: "Banimento aplicado",
        };
        return { ok: true, message: `${applied[type]}. A pessoa recebeu um aviso com o motivo.` };
    } catch (error) {
        return { error: error instanceof Error ? error.message : "Não foi possível aplicar a punição agora." };
    }
}

/** Desfaz uma punição (só admin; o banco também confere). */
export async function revokeSanction(sanctionId: string): Promise<{ ok: boolean; error?: string }> {
    try {
        const viewer = await requireStaffViewer();
        if (viewer.role !== "admin") {
            throw new Error("Só admin pode desfazer punições.");
        }
        await services.sanctions.revoke(String(sanctionId));
        revalidatePath("/panel/sanctions");
        revalidatePath("/panel/log");
        return { ok: true };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : "Não foi possível desfazer agora." };
    }
}

/** Sugestões de contas para a busca de punições enquanto a equipe digita o apelido (até 10). */
export async function searchSanctionMembers(query: string): Promise<SanctionMember[]> {
    await requireStaffViewer();
    return services.sanctions.searchMembers(String(query).slice(0, 40));
}
