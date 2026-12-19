import { MAX_PROFILE_IMAGE_SIZE_MB } from "@/lib/constants";
import type { ProfileImageKind } from "@/types";

interface ProfileImageSpec {
    width: number;
    height: number;
    shape: string;
    tip: string;
}

/**
 * Medidas recomendadas de cada imagem do perfil, alinhadas ao que o servidor gera (foto 320×320 cortada,
 * banner 1500×500 cortado, fundo até 1920 px sem corte) e a como o perfil exibe cada uma.
 */
export const PROFILE_IMAGE_SPECS: Record<ProfileImageKind, ProfileImageSpec> = {
    avatar: {
        width: 400,
        height: 400,
        shape: "Quadrada",
        tip: "Aparece em círculo: deixe o rosto ou o desenho no centro.",
    },
    banner: {
        width: 1500,
        height: 500,
        shape: "Horizontal 3:1",
        tip: "Em telas largas, um pouco de cima e de baixo fica de fora: deixe o principal no meio.",
    },
    background: {
        width: 1920,
        height: 1080,
        shape: "Horizontal 16:9",
        tip: "Cobre a página inteira; no celular aparece mais a parte do meio.",
    },
};

/** Resumo curto das medidas para mostrar no hover: formato, tamanho ideal e limite de arquivo. */
export function profileImageSpecLine(kind: ProfileImageKind): string {
    const spec = PROFILE_IMAGE_SPECS[kind];
    return `${spec.shape} · ${spec.width} × ${spec.height} px · até ${MAX_PROFILE_IMAGE_SIZE_MB} MB`;
}

/** Lê largura e altura da imagem escolhida no navegador; devolve null se o navegador não conseguir. */
export async function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
    if (typeof createImageBitmap !== "function") {
        return null;
    }
    try {
        const bitmap = await createImageBitmap(file);
        const size = { width: bitmap.width, height: bitmap.height };
        bitmap.close();
        return size;
    } catch {
        return null;
    }
}

/**
 * Avisa, depois de salvar, se a imagem pode ficar borrada (bem menor que o ideal) ou se teve as bordas cortadas
 * (formato muito diferente). A imagem nunca é esticada: o que não cabe no formato é cortado.
 */
export function profileImageNote(kind: ProfileImageKind, size: { width: number; height: number } | null): string | null {
    if (!size) {
        return null;
    }
    const spec = PROFILE_IMAGE_SPECS[kind];
    if (size.width < spec.width * 0.75 || size.height < spec.height * 0.75) {
        return `Ela tem ${size.width} × ${size.height} px e pode ficar borrada. O ideal é ${spec.width} × ${spec.height} px.`;
    }
    const ratio = size.width / size.height;
    const ideal = spec.width / spec.height;
    if (Math.abs(ratio - ideal) / ideal > 0.25) {
        return kind === "background"
            ? `O formato é diferente de ${spec.shape.toLowerCase()}, então partes das bordas podem ficar de fora da tela.`
            : `O formato é diferente de ${spec.shape.toLowerCase()}, então as bordas foram cortadas para caber.`;
    }
    return null;
}
