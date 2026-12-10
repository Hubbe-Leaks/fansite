// Regras da enquete (as mesmas que o banco confere em 0012_polls.sql).
export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 4;
export const POLL_OPTION_MAX_LENGTH = 60;

/**
 * Lê as opções da enquete enviadas no formulário (campo "pollOptions", repetido).
 * Sem opções = publicação sem enquete. Devolve as opções limpas ou a mensagem de erro.
 */
export function parsePollOptions(values: FormDataEntryValue[]): { options: string[]; error?: string } {
    const options = values.map((value) => String(value).trim()).filter(Boolean);
    if (options.length === 0) {
        return { options: [] };
    }
    if (options.length < POLL_MIN_OPTIONS) {
        return { options, error: `A enquete precisa de pelo menos ${POLL_MIN_OPTIONS} opções.` };
    }
    if (options.length > POLL_MAX_OPTIONS) {
        return { options, error: `A enquete pode ter no máximo ${POLL_MAX_OPTIONS} opções.` };
    }
    if (options.some((option) => option.length > POLL_OPTION_MAX_LENGTH)) {
        return { options, error: `Cada opção pode ter até ${POLL_OPTION_MAX_LENGTH} caracteres.` };
    }
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
        return { options, error: "As opções da enquete precisam ser diferentes." };
    }
    return { options };
}
