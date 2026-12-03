export type Theme = "dark" | "light";

export const THEME_COOKIE = "leaks_theme";

/** Tema escuro é o padrão da marca (fundo Preto). */
export function parseTheme(value: string | undefined): Theme {
    return value === "light" ? "light" : "dark";
}
