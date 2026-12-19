import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.join(root, "logo", "backgrounds");
const outputDir = path.join(root, "public", "brand");
const widths = [768, 1366, 1920];

/**
 * Gera o fundo em WebP leve para celular (768), notebook (1366) e tela grande (1920).
 * Pixel art pequena (menos de 1200px) é dobrada antes, sem suavizar, para não ficar borrada em telas grandes.
 */
async function optimizeBackground(file) {
    const name = path.basename(file, path.extname(file));
    const source = path.join(sourceDir, file);
    const { width: sourceWidth = 0 } = await sharp(source).metadata();
    const base = sourceWidth < 1200 ? await sharp(source).resize({ width: sourceWidth * 2, kernel: "nearest" }).png().toBuffer() : source;
    for (const width of widths) {
        await sharp(base)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 72 })
            .toFile(path.join(outputDir, `${name}-${width}.webp`));
    }
}

await mkdir(outputDir, { recursive: true });
const files = (await readdir(sourceDir)).filter((file) => /\.(jpe?g|png)$/i.test(file));
for (const file of files) {
    await optimizeBackground(file);
}
console.log(`${files.length} fundo(s) otimizado(s) em`, outputDir);
