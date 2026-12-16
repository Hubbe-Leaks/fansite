import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.join(root, "logo", "backgrounds");
const outputDir = path.join(root, "public", "brand");
const widths = [768, 1366, 1920];

/** Gera o fundo em WebP leve para celular (768), notebook (1366) e tela grande (1920). */
async function optimizeBackground(file) {
    const name = path.basename(file, path.extname(file));
    for (const width of widths) {
        await sharp(path.join(sourceDir, file))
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
