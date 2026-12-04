import "server-only";
import sharp from "sharp";

// Processamento de imagens enviadas pela comunidade. Sempre no servidor (grátis: nada de
// transformação paga do Supabase). O arquivo original nunca é guardado.

/** Formatos aceitos, conferidos pelo CONTEÚDO do arquivo (não pela extensão nem pelo tipo informado). */
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
/** Limite de pixels: barra "bombas de descompressão" (arquivo pequeno que vira imagem gigante na memória). */
const MAX_INPUT_PIXELS = 40_000_000;

export interface ProcessedImage {
    data: Buffer;
    width: number;
    height: number;
}

/**
 * Versão desfocada para LEAK em contagem regressiva: pequena e borrada de verdade (os detalhes são
 * descartados no próprio arquivo, não escondidos por CSS), então não dá para "tirar o desfoque".
 */
export async function toBlurredWebp(processed: Buffer): Promise<Buffer> {
    // 1º reduz para no máximo 48 px (os detalhes somem de verdade); 2º amplia de volta e suaviza.
    const tiny = await sharp(processed).resize(48, 48, { fit: "inside" }).toBuffer();
    return sharp(tiny).resize(480, 480, { fit: "inside", kernel: "cubic" }).blur(12).webp({ quality: 50 }).toBuffer();
}

/**
 * Valida e recria a imagem em WebP: corrige a rotação, redimensiona e descarta metadados
 * (EXIF, localização, câmera) — o sharp não copia metadados por padrão.
 */
export async function toSafeWebp(
    input: Buffer,
    size: { width: number; height?: number; fit: "cover" | "inside" },
): Promise<ProcessedImage> {
    const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });
    const meta = await image.metadata();
    if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) {
        throw new Error("Formato não aceito. Use JPG, PNG ou WebP.");
    }
    const { data, info } = await image
        .rotate()
        .resize(size.width, size.height, { fit: size.fit, position: "attention", withoutEnlargement: size.fit === "inside" })
        .webp({ quality: 80 })
        .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
}
