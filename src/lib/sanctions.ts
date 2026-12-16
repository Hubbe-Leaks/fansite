import type { Sanction, SanctionReason, SanctionType } from "@/types";

const DAY = 24 * 60 * 60 * 1000;
export const WARNING_ACTIVE_DAYS = 90;
const SUSPENSION_MEMORY_DAYS = 365;

/** Motivos graves: a equipe pode pular a escada (suspensão de 7 dias ou banimento direto). */
export const SEVERE_REASONS: SanctionReason[] = ["personal_data", "offense", "scam", "inappropriate", "farm"];

export interface SanctionSuggestion {
    type: SanctionType;
    days: 3 | 7 | null;
    why: string;
}

export interface SanctionStanding {
    activeWarnings: number;
    recentSuspensions: number;
    hasRecentHistory: boolean;
}

/** Resume o histórico que conta para a escada: advertências dos últimos 90 dias e suspensões do último ano (sem as desfeitas). */
export function standingOf(history: Sanction[], now = Date.now()): SanctionStanding {
    const valid = history.filter((item) => !item.revokedAt);
    const age = (item: Sanction) => now - new Date(item.createdAt).getTime();
    return {
        activeWarnings: valid.filter((item) => item.type === "warning" && age(item) <= WARNING_ACTIVE_DAYS * DAY).length,
        recentSuspensions: valid.filter((item) => item.type === "suspension" && age(item) <= SUSPENSION_MEMORY_DAYS * DAY).length,
        hasRecentHistory: valid.some((item) => age(item) <= WARNING_ACTIVE_DAYS * DAY),
    };
}

/**
 * Próximo degrau sugerido pela escada (a equipe confirma ou escolhe outro):
 * 2 suspensões no último ano → banimento; 2 advertências ativas → suspensão (7 dias se já foi suspenso no ano, senão 3);
 * algo nos últimos 90 dias → advertência; primeira vez → aviso.
 */
export function suggestSanction(history: Sanction[], now = Date.now()): SanctionSuggestion {
    const standing = standingOf(history, now);
    if (standing.recentSuspensions >= 2) {
        return { type: "ban", days: null, why: "Já teve 2 suspensões no último ano." };
    }
    if (standing.activeWarnings >= 2) {
        return standing.recentSuspensions === 1
            ? { type: "suspension", days: 7, why: "Tem 2 advertências ativas e já foi suspenso no último ano." }
            : { type: "suspension", days: 3, why: "Tem 2 advertências ativas." };
    }
    if (standing.hasRecentHistory) {
        return { type: "warning", days: null, why: "Já recebeu punição nos últimos 90 dias." };
    }
    return { type: "notice", days: null, why: "Primeira vez: comece com um aviso." };
}

/** Se a punição ainda está valendo: suspensão até acabar, banimento até ser desfeito, advertência enquanto conta. */
export function isSanctionActive(item: Sanction, now = Date.now()): boolean {
    if (item.revokedAt) {
        return false;
    }
    if (item.type === "ban") {
        return true;
    }
    if (item.type === "notice") {
        return false;
    }
    return item.expiresAt !== null && new Date(item.expiresAt).getTime() > now;
}

/** Mensagem para quem está suspenso tentar interagir (ou null se a conta está liberada). */
export function suspensionMessage(suspendedUntil: string | null, now = Date.now()): string | null {
    if (!suspendedUntil || new Date(suspendedUntil).getTime() <= now) {
        return null;
    }
    const until = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(
        new Date(suspendedUntil),
    );
    return `Sua conta está suspensa até ${until}. Até lá, você pode ler, mas não pode interagir nem publicar com seu perfil.`;
}
