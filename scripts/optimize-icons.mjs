import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceRoot = path.join(root, "logo", "icons");
const outputRoot = path.join(root, "public", "icons");
const groups = ["feed", "faq"];
const sizes = [16, 28, 32, 56];

/** Recorta a sobra transparente, centraliza num quadrado e gera WebP em 16/32px (etiquetas) e 28/56px (filtros) para cada ícone. */
async function optimizeIcon(source, outputDir, name) {
    const trimmed = await sharp(source).trim().toBuffer({ resolveWithObject: true });
    const side = Math.max(trimmed.info.width, trimmed.info.height);
    const square = await sharp(trimmed.data)
        .extend({
            top: Math.floor((side - trimmed.info.height) / 2),
            bottom: Math.ceil((side - trimmed.info.height) / 2),
            left: Math.floor((side - trimmed.info.width) / 2),
            right: Math.ceil((side - trimmed.info.width) / 2),
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .toBuffer();
    for (const size of sizes) {
        await sharp(square)
            .resize(size, size, { kernel: "lanczos3" })
            .webp({ quality: 85, alphaQuality: 90 })
            .toFile(path.join(outputDir, `${name}-${size}.webp`));
    }
}

for (const group of groups) {
    const sourceDir = path.join(sourceRoot, group);
    const outputDir = path.join(outputRoot, group);
    await mkdir(outputDir, { recursive: true });
    const files = (await readdir(sourceDir)).filter((file) => file.endsWith(".png"));
    for (const file of files) {
        await optimizeIcon(path.join(sourceDir, file), outputDir, path.basename(file, ".png"));
    }
    console.log(`${files.length} ícones de ${group} otimizados em`, outputDir);
}
