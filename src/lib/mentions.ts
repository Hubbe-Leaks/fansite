const MENTION_PATTERN = /(^|[^A-Za-z0-9._-])@([A-Za-z0-9._-]{3,20})/g;
const TYPING_PATTERN = /(?:^|[^A-Za-z0-9._-])@([A-Za-z0-9._-]{0,20})$/;

export type TextPart = { text: string; nickname?: undefined } | { text: string; nickname: string };

/**
 * Separa o texto em pedaços comuns e marcações @apelido (mesma regra do banco ao avisar quem foi marcado).
 * Pontos no fim do apelido ficam fora do link ("@bia." marca "bia").
 */
export function splitMentions(text: string): TextPart[] {
    const parts: TextPart[] = [];
    let last = 0;
    for (const match of text.matchAll(MENTION_PATTERN)) {
        const start = (match.index ?? 0) + match[1].length;
        let nickname = match[2];
        const trimmed = nickname.replace(/\.+$/, "");
        if (trimmed.length >= 3) {
            nickname = trimmed;
        }
        if (start > last) {
            parts.push({ text: text.slice(last, start) });
        }
        parts.push({ text: `@${nickname}`, nickname });
        last = start + 1 + nickname.length;
    }
    if (last < text.length) {
        parts.push({ text: text.slice(last) });
    }
    return parts;
}

/** Se o cursor está logo depois de um "@apelido" sendo digitado, devolve onde ele começa e o que já foi digitado. */
export function findTypingMention(value: string, caret: number): { start: number; query: string } | null {
    const match = TYPING_PATTERN.exec(value.slice(0, caret));
    if (!match) {
        return null;
    }
    return { start: caret - match[1].length - 1, query: match[1] };
}
