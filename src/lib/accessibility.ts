export type DockSide = "left" | "right";

export interface AccessibilityPrefs {
    highContrast: boolean;
    grayscale: boolean;
    selectionReader: boolean;
    dockSide: DockSide;
    dockTop: number;
}

export const CONTRAST_COOKIE = "leaks_contrast";
export const GRAYSCALE_COOKIE = "leaks_grayscale";
export const DOCK_COOKIE = "leaks_a11y_dock";
export const READER_COOKIE = "leaks_reader";

export const DOCK_TOP_DEFAULT = 0.7;
const DOCK_TOP_MIN = 0.12;
const DOCK_TOP_MAX = 0.92;

/** Limita a altura do botão (fração da tela) para ele nunca ficar atrás do cabeçalho nem sair da tela. */
export function clampDockTop(value: number): number {
    if (!Number.isFinite(value)) {
        return DOCK_TOP_DEFAULT;
    }
    return Math.min(DOCK_TOP_MAX, Math.max(DOCK_TOP_MIN, value));
}

/** Lê o cookie "lado:altura" do botão de acessibilidade. Padrão: lado direito. */
export function parseDock(value: string | undefined): { side: DockSide; top: number } {
    const [side, top] = (value ?? "").split(":");
    return {
        side: side === "left" ? "left" : "right",
        top: top ? clampDockTop(Number(top)) : DOCK_TOP_DEFAULT,
    };
}

/** Monta as preferências de acessibilidade a partir dos cookies, para o servidor já renderizar o modo certo. */
export function parseAccessibilityPrefs(read: (name: string) => string | undefined): AccessibilityPrefs {
    const dock = parseDock(read(DOCK_COOKIE));
    return {
        highContrast: read(CONTRAST_COOKIE) === "on",
        grayscale: read(GRAYSCALE_COOKIE) === "on",
        selectionReader: read(READER_COOKIE) !== "off",
        dockSide: dock.side,
        dockTop: dock.top,
    };
}
