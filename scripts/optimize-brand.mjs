import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.resolve(process.argv[2] ?? path.join(root, "..", "logo"));
const brandDir = path.join(root, "public", "brand");
const appDir = path.join(root, "src", "app");

const sources = {
    logo: path.join(sourceDir, "Gemini_Generated_Image_46f10d545bca6991.png"),
    icon: path.join(sourceDir, "Gemini_Generated_Image_4bb3d13d7bd54634 (1).png"),
    circle: path.join(sourceDir, "Gemini_Generated_Image_4bb3d13d7bd54634.jpeg"),
};

/** Corta as sobras transparentes em volta da arte, para o logo e o ícone ocuparem o espaço todo. */
async function trimmed(file) {
    return sharp(file).trim({ threshold: 1 }).png().toBuffer();
}

/** O ícone redondo veio em JPEG com cantos pretos: aplica uma máscara circular para deixar os cantos transparentes. */
async function circular(file) {
    const { width = 0, height = 0 } = await sharp(file).metadata();
    const size = Math.min(width, height);
    const radius = size / 2 - 4;
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="#fff"/></svg>`);
    return sharp(file).resize(size, size).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}

await mkdir(brandDir, { recursive: true });
const logo = await trimmed(sources.logo);
const icon = await trimmed(sources.icon);
const circle = await circular(sources.circle);

const logoWidths = [160, 320, 414, 768, 1140];
for (const width of logoWidths) {
    await sharp(logo)
        .resize({ width })
        .webp({ quality: 82 })
        .toFile(path.join(brandDir, `logo-${width}.webp`));
}

for (const size of [32, 64, 128, 256]) {
    await sharp(icon)
        .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 85 })
        .toFile(path.join(brandDir, `icon-${size}.webp`));
}

for (const size of [192, 512]) {
    await sharp(circle)
        .resize(size, size)
        .webp({ quality: 85 })
        .toFile(path.join(brandDir, `icon-circle-${size}.webp`));
}

await sharp(icon).resize(64, 64, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(appDir, "icon.png"));
await sharp(circle).resize(180, 180).flatten({ background: "#002B5E" }).png().toFile(path.join(appDir, "apple-icon.png"));

await sharp({
    create: { width: 1200, height: 630, channels: 4, background: "#002B5E" },
})
    .composite([
        {
            input: await sharp(logo).resize({ width: 960, height: 500, fit: "inside" }).toBuffer(),
            gravity: "center",
        },
    ])
    .jpeg({ quality: 82 })
    .toFile(path.join(appDir, "opengraph-image.jpg"));

console.log("Marca otimizada em", brandDir);
