// Cores do nick escolhidas pelo usuário, com ajuste automático de contraste (WCAG 2.2 AA, 4.5:1).
// Uma mesma cor não passa nos dois temas (escura demais no preto ou clara demais no branco),
// então guardamos a cor escolhida e derivamos uma versão para cada tema, mantendo o matiz.
import type { CSSProperties } from "react";
import type { NickColor, NickPaint } from "@/types";

export const MIN_CONTRAST = 4.5;

/** Fundo mais difícil de cada tema (a superfície mais clara do escuro e a mais escura do claro). */
const WORST_DARK_BG = "#1c1c1c";
const WORST_LIGHT_BG = "#e3eefa";

const HEX = /^#[0-9a-f]{6}$/i;

export function isHexColor(value: string): boolean {
    return HEX.test(value);
}

function toRgb(hex: string): [number, number, number] {
    const value = hex.replace("#", "");
    return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex([r, g, b]: [number, number, number]): string {
    return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;
}

function luminance(hex: string): number {
    const [r, g, b] = toRgb(hex).map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
    const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
}

/** Mistura a cor com branco (fundo escuro) ou preto (fundo claro) até atingir o contraste mínimo. */
function adaptTo(hex: string, background: string): string {
    if (contrastRatio(hex, background) >= MIN_CONTRAST) {
        return hex;
    }
    const target: [number, number, number] = luminance(background) < 0.5 ? [255, 255, 255] : [0, 0, 0];
    const base = toRgb(hex);
    for (let step = 1; step <= 20; step++) {
        const t = step / 20;
        const mixed = toHex(base.map((v, i) => v + (target[i] - v) * t) as [number, number, number]);
        if (contrastRatio(mixed, background) >= MIN_CONTRAST) {
            return mixed;
        }
    }
    return toHex(target);
}

export interface ThemedColor {
    original: string;
    dark: string;
    light: string;
}

export function themed(hex: string): ThemedColor {
    return { original: hex, dark: adaptTo(hex, WORST_DARK_BG), light: adaptTo(hex, WORST_LIGHT_BG) };
}

/** Níveis que usam cores escolhidas pela pessoa (NickPaint). */
export function isPaintedNick(color: NickColor | undefined): color is "custom" | "glow" | "gradient" {
    return color === "custom" || color === "glow" || color === "gradient";
}

/** Variáveis CSS que o nick usa (lidas com light-dark() conforme o tema). */
export function nickPaintStyle(paint: NickPaint | null | undefined): CSSProperties | undefined {
    if (!paint || !isHexColor(paint.from)) {
        return undefined;
    }
    const from = themed(paint.from);
    const to = paint.to && isHexColor(paint.to) ? themed(paint.to) : from;
    return {
        "--nick-from-dark": from.dark,
        "--nick-from-light": from.light,
        "--nick-to-dark": to.dark,
        "--nick-to-light": to.light,
    } as CSSProperties;
}

/** Cor de texto (preto ou branco) com melhor contraste sobre um fundo de uma ou duas cores. */
export function readableTextOn(...backgrounds: string[]): string {
    const options = ["#ffffff", "#1e1e1e"];
    return options.reduce((best, option) => {
        const worst = Math.min(...backgrounds.map((bg) => contrastRatio(option, bg)));
        const bestWorst = Math.min(...backgrounds.map((bg) => contrastRatio(best, bg)));
        return worst > bestWorst ? option : best;
    });
}

/** Variáveis CSS do avatar pintado com a cor (ou gradiente) do nick. */
export function avatarPaintStyle(paint: NickPaint | null | undefined): CSSProperties | undefined {
    if (!paint || !isHexColor(paint.from)) {
        return undefined;
    }
    const to = paint.to && isHexColor(paint.to) ? paint.to : paint.from;
    return {
        "--avatar-from": paint.from,
        "--avatar-to": to,
        "--avatar-text": readableTextOn(paint.from, to),
    } as CSSProperties;
}
