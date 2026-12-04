// Formatadores pt-BR com fuso fixo, para o HTML do servidor e do cliente baterem (sem erro de hidratação).
const TIME_ZONE = "America/Sao_Paulo";

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
});

const numberFormatter = new Intl.NumberFormat("pt-BR");

export function formatDateTime(iso: string): string {
    return dateTimeFormatter.format(new Date(iso));
}

export function formatDate(iso: string): string {
    return dateFormatter.format(new Date(iso));
}

export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

/** Cria um trecho curto para citações ("resposta que marca"). */
export function toExcerpt(text: string, max = 90): string {
    const clean = text.replace(/\s+/g, " ").trim();
    return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: TIME_ZONE });

/** Tempo relativo curto, estilo timeline: "agora", "5 min", "3 h", "02 de dez.". Inclui versão longa para leitores de tela. */
export function formatRelative(iso: string, now = Date.now()): { short: string; long: string } {
    const diffMinutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    if (diffMinutes < 1) {
        return { short: "agora", long: "agora mesmo" };
    }
    if (diffMinutes < 60) {
        return { short: `${diffMinutes} min`, long: `há ${diffMinutes} ${diffMinutes === 1 ? "minuto" : "minutos"}` };
    }
    const hours = Math.floor(diffMinutes / 60);
    if (hours < 24) {
        return { short: `${hours} h`, long: `há ${hours} ${hours === 1 ? "hora" : "horas"}` };
    }
    const date = shortDateFormatter.format(new Date(iso));
    return { short: date, long: `em ${formatDateTime(iso)}` };
}

/** Texto → trecho de URL: sem acento, minúsculo, só letras, números e hífen. */
export function slugify(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
