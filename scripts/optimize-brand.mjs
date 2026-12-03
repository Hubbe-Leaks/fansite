// Gera as versões otimizadas da marca (WebP + ícones) a partir dos PNGs originais.
// Uso: npm run optimize:brand  (origem padrão: ../logo)
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.resolve(process.argv[2] ?? path.join(root, "..", "logo"));
const brandDir = path.join(root, "public", "brand");
const appDir = path.join(root, "src", "app");

await mkdir(brandDir, { recursive: true });

// Logo completa: larguras para o cabeçalho (1x/2x) e para páginas institucionais.
const logoWidths = [160, 320, 414, 768, 1140];
for (const width of logoWidths) {
    await sharp(path.join(sourceDir, "LeaksLogo.png"))
        .resize({ width })
        .webp({ quality: 82 })
        .toFile(path.join(brandDir, `logo-${width}.webp`));
}

// Ícone sem fundo: selos, marca d'água e avatar padrão.
for (const size of [32, 64, 128, 256]) {
    await sharp(path.join(sourceDir, "IconLeaks.png"))
        .resize(size, size)
        .webp({ quality: 85 })
        .toFile(path.join(brandDir, `icon-${size}.webp`));
}

// Ícone circular: redes sociais e ícone do app.
for (const size of [192, 512]) {
    await sharp(path.join(sourceDir, "IconCircle.png"))
        .resize(size, size)
        .webp({ quality: 85 })
        .toFile(path.join(brandDir, `icon-circle-${size}.webp`));
}

// Favicon e apple-icon (convenção de arquivos do App Router).
await sharp(path.join(sourceDir, "IconLeaks.png")).resize(64, 64).png().toFile(path.join(appDir, "icon.png"));
await sharp(path.join(sourceDir, "IconCircle.png")).resize(180, 180).png().toFile(path.join(appDir, "apple-icon.png"));

// Imagem padrão de compartilhamento (Open Graph) 1200x630 sobre o Preto.
await sharp({
    create: { width: 1200, height: 630, channels: 4, background: "#1E1E1E" },
})
    .composite([
        {
            input: await sharp(path.join(sourceDir, "LeaksLogo.png")).resize({ width: 900 }).toBuffer(),
            gravity: "center",
        },
    ])
    .jpeg({ quality: 82 })
    .toFile(path.join(appDir, "opengraph-image.jpg"));

console.log("Marca otimizada em", brandDir);
