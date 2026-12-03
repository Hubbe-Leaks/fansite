// Utilitários de calendário compartilhados (fuso fixo de São Paulo, para servidor e cliente baterem).
import type { IconName } from "@/components/Icon/Icon";
import type { CalendarDateType } from "@/types";

export const CALENDAR_TIME_ZONE = "America/Sao_Paulo";

export const CALENDAR_TYPE_ICONS: Record<CalendarDateType, IconName> = {
    rare: "gem",
    launch: "rocket",
    event: "star",
    meeting: "people",
};

export const WEEKDAYS = [
    { short: "Dom", initial: "D", full: "Domingo" },
    { short: "Seg", initial: "S", full: "Segunda" },
    { short: "Ter", initial: "T", full: "Terça" },
    { short: "Qua", initial: "Q", full: "Quarta" },
    { short: "Qui", initial: "Q", full: "Quinta" },
    { short: "Sex", initial: "S", full: "Sexta" },
    { short: "Sáb", initial: "S", full: "Sábado" },
];

/** Chave do dia no fuso de São Paulo, no formato AAAA-MM-DD. */
export function dayKey(value: string | Date): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: CALENDAR_TIME_ZONE }).format(new Date(value));
}

export interface MonthRef {
    year: number;
    /** 1 a 12 */
    month: number;
}

export function currentMonth(): MonthRef {
    const [year, month] = dayKey(new Date()).split("-").map(Number);
    return { year, month };
}

/** Lê "AAAA-MM" da URL; valores inválidos caem no mês atual. */
export function parseMonthParam(value: string | undefined): MonthRef {
    const match = value?.match(/^(\d{4})-(\d{2})$/);
    if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]);
        if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) {
            return { year, month };
        }
    }
    return currentMonth();
}

export function shiftMonth({ year, month }: MonthRef, delta: number): MonthRef {
    const index = year * 12 + (month - 1) + delta;
    return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function monthParam({ year, month }: MonthRef): string {
    return `${year}-${String(month).padStart(2, "0")}`;
}

export function monthLabel({ year, month }: MonthRef): string {
    const label = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
        new Date(Date.UTC(year, month - 1, 15)),
    );
    return label.charAt(0).toUpperCase() + label.slice(1);
}

export interface GridDay {
    day: number;
    key: string;
}

/** Semanas do mês (domingo a sábado), com null nos dias fora do mês. */
export function buildMonthGrid({ year, month }: MonthRef): (GridDay | null)[][] {
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cells: (GridDay | null)[] = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, index) => ({
            day: index + 1,
            key: `${year}-${String(month).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`,
        })),
    ];
    while (cells.length % 7 !== 0) {
        cells.push(null);
    }
    return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}
