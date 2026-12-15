export type LanguageCode = "pt-BR" | "pt-PT" | "en";

export interface Language {
    code: LanguageCode;
    short: string;
    label: string;
}

export const LANGUAGES: Language[] = [
    { code: "pt-BR", short: "PT-BR", label: "Português (Brasil)" },
    { code: "pt-PT", short: "PT-PT", label: "Português (Portugal)" },
    { code: "en", short: "EN", label: "English" },
];

export const DEFAULT_LANGUAGE: LanguageCode = "pt-BR";

export const TRANSLATE_COOKIE = "googtrans";

/** Lê o cookie do Google Tradutor ("/pt/en") e devolve o idioma escolhido; qualquer outro valor vira PT-BR. */
export function parseLanguage(value: string | undefined): LanguageCode {
    const target = value?.split("/").pop();
    return LANGUAGES.some((language) => language.code === target && target !== DEFAULT_LANGUAGE) ? (target as LanguageCode) : DEFAULT_LANGUAGE;
}
