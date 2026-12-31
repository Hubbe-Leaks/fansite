import type { CSSProperties } from "react";
import { contrastRatio } from "@/lib/nickColor";

const DARK_TEXT = "#1e1e1e";
const LIGHT_TEXT = "#ffffff";

/** Primeira cor da lista com o contraste mínimo sobre o fundo; se nenhuma passar, a cor do texto. */
function firstReadable(background: string, candidates: string[], min: number, fallback: string): string {
    return candidates.find((color) => contrastRatio(color, background) >= min) ?? fallback;
}

/** Mistura duas cores #rrggbb (amount = quanto de `b`). */
function mix(a: string, b: string, amount: number): string {
    const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const [ra, ga, ba] = parse(a);
    const [rb, gb, bb] = parse(b);
    const channel = (x: number, y: number) => Math.round(x + (y - x) * amount).toString(16).padStart(2, "0");
    return `#${channel(ra, rb)}${channel(ga, gb)}${channel(ba, bb)}`;
}

/**
 * Cor do bloco ajustada para o texto passar 4.5:1 (inclusive no bloco elevado).
 * Cores médias (cinza, vermelho puro…) não passam nem com preto nem com branco: o tom é escurecido
 * ou clareado só o necessário, mantendo a cor escolhida.
 */
function readablePanel(chosen: string): { panel: string; raised: string; text: string } {
    const text = contrastRatio(DARK_TEXT, chosen) >= contrastRatio(LIGHT_TEXT, chosen) ? DARK_TEXT : LIGHT_TEXT;
    const away = text === LIGHT_TEXT ? "#000000" : "#ffffff";
    for (let step = 0; step <= 20; step++) {
        const panel = mix(chosen, away, step * 0.05);
        const raised = mix(panel, text, 0.06);
        if (contrastRatio(text, panel) >= 4.5 && contrastRatio(text, raised) >= 4.5) {
            return { panel, raised, text };
        }
    }
    return { panel: away, raised: mix(away, text, 0.06), text };
}

/** Tokens do tema recalculados para a cor dos blocos. */
function panelTokens(chosen: string): Record<string, string> {
    const { panel, raised, text } = readablePanel(chosen);
    const accent = firstReadable(raised, ["#6fa8ff", "#004aa2", "#003a80", "#b3d1ff"], 4.5, text);
    const depth = text === LIGHT_TEXT ? 0.3 : 0.05;
    const inset = [depth, (depth * 2) / 3, depth / 3].map((amount) => mix(panel, "#000000", amount)).find((color) => contrastRatio(text, color) >= 4.5) ?? panel;
    return {
        "--color-bg": inset,
        "--color-surface": panel,
        "--color-profile-panel": panel,
        "--color-surface-raised": raised,
        "--color-tile-bg": raised,
        "--color-text": text,
        "--color-text-muted": text,
        "--color-text-hover": firstReadable(panel, [mix(text, panel, 0.35), mix(text, panel, 0.2)], 4.5, text),
        "--color-accent": accent,
        "--color-link": accent,
        "--color-selected": accent,
        "--color-accent-hover": firstReadable(raised, ["#b3d1ff", "#003a80", "#6fa8ff", "#004aa2"].filter((c) => c !== accent), 4.5, text),
        "--color-divider": mix(panel, text, 0.18),
        "--color-glass-border": mix(panel, text, 0.18),
        "--color-border-input": firstReadable(panel, [mix(panel, text, 0.55), mix(panel, text, 0.7)], 3, text),
        "--color-secondary-text": firstReadable(raised, ["#fdc603", "#7a5900", "#5c4300"], 4.5, text),
        "--color-success-text": firstReadable(raised, ["#3ddc97", "#0b7046", "#06452b"], 4.5, text),
        "--color-danger-text": firstReadable(raised, ["#ff9696", "#b3261e", "#7a1a14"], 4.5, text),
        "--color-like": firstReadable(raised, ["#ff5c5c", "#c62828", "#8e1b1b"], 4.5, text),
        "--color-focus": firstReadable(panel, ["#fdc603", "#7a5900"], 3, text),
        "--color-glass-shine": text === LIGHT_TEXT ? "rgb(255 255 255 / 6%)" : "rgb(255 255 255 / 45%)",
        "--color-glass-tint": text === LIGHT_TEXT ? "rgb(255 255 255 / 7%)" : "rgb(0 0 0 / 5%)",
    };
}

/** Esquema claro/escuro do bloco: o nick e os campos nativos escolhem a variante legível (light-dark()). */
function panelScheme(chosen: string): "dark" | "light" {
    return readablePanel(chosen).text === LIGHT_TEXT ? "dark" : "light";
}

/** Estilo da página de perfil: cor de fundo (--profile-bg), imagem de fundo e, se escolhida, a cor dos blocos. */
export function profileThemeStyle(background: string | null, panel: string | null, backgroundImage: string | null = null): CSSProperties | undefined {
    if (!background && !panel && !backgroundImage) {
        return undefined;
    }
    return {
        ...(background ? { "--profile-bg": background } : {}),
        ...(backgroundImage ? { "--profile-bg-image": `url("${backgroundImage}")` } : {}),
        ...(panel ? { ...panelTokens(panel), colorScheme: panelScheme(panel) } : {}),
    } as CSSProperties;
}

/** Aplica o tema direto no elemento (prévia ao vivo no seletor, antes de salvar). */
export function applyProfileTheme(element: HTMLElement, background: string | null, panel: string | null) {
    ["--profile-bg", "color-scheme", ...Object.keys(panelTokens("#000000"))].forEach((name) => element.style.removeProperty(name));
    if (background) {
        element.style.setProperty("--profile-bg", background);
    }
    if (panel) {
        Object.entries(panelTokens(panel)).forEach(([name, value]) => element.style.setProperty(name, value));
        element.style.setProperty("color-scheme", panelScheme(panel));
    }
}
