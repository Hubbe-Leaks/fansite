export const TITLE_MAX_LENGTH = 80;

/** Posição onde a primeira linha deve quebrar: último espaço antes do limite, ou o próprio limite se não houver espaço. */
function breakPoint(line: string): number {
    const space = line.lastIndexOf(" ", TITLE_MAX_LENGTH);
    return space > TITLE_MAX_LENGTH / 2 ? space : TITLE_MAX_LENGTH;
}

/**
 * Separa o título (primeira linha, no máximo 80 caracteres) do resto do texto.
 * Primeira linha comprida demais é cortada no último espaço e o excesso volta para o corpo, então não dá para
 * transformar um parágrafo inteiro em título (nem enviando direto para a API).
 */
export function splitTitle(text: string): { title: string; body: string } {
    const normalized = text.replace(/\r\n/g, "\n").trim();
    const newline = normalized.indexOf("\n");
    const firstLine = (newline === -1 ? normalized : normalized.slice(0, newline)).trim();
    const rest = newline === -1 ? "" : normalized.slice(newline + 1).trim();
    if (firstLine.length <= TITLE_MAX_LENGTH) {
        return { title: firstLine, body: rest };
    }
    const cut = breakPoint(firstLine);
    const overflow = firstLine.slice(cut).trim();
    return { title: firstLine.slice(0, cut).trim(), body: [overflow, rest].filter(Boolean).join("\n") };
}

/**
 * Enquanto a pessoa digita: se a primeira linha passar de 80 caracteres, pula para a linha de baixo sozinho
 * (troca o último espaço por quebra de linha, ou insere a quebra no limite). Devolve o texto e a nova posição do cursor.
 */
export function enforceTitleLine(value: string, caret: number): { value: string; caret: number } {
    const newline = value.indexOf("\n");
    const firstLine = newline === -1 ? value : value.slice(0, newline);
    if (firstLine.length <= TITLE_MAX_LENGTH) {
        return { value, caret };
    }
    const cut = breakPoint(firstLine);
    if (firstLine[cut] === " ") {
        return { value: `${value.slice(0, cut)}\n${value.slice(cut + 1)}`, caret };
    }
    return { value: `${value.slice(0, cut)}\n${value.slice(cut)}`, caret: caret >= cut ? caret + 1 : caret };
}
