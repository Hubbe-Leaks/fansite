import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "node_modules", "emojibase-data", "pt");
const outputDir = path.join(root, "public", "emoji");
const MAX_VERSION = 15;
const MAX_TAGS = 6;
const GROUP_ICONS = { 0: "😀", 1: "👋", 3: "🐶", 4: "🍔", 5: "🏨", 6: "⚽", 7: "💡", 8: "❤️", 9: "🏳️" };

/**
 * Gera public/emoji/pt-BR.json a partir do emojibase-data (MIT): só o emoji, o nome em português,
 * a categoria e algumas palavras-chave, sem tons de pele e sem emojis novos demais (que viram quadradinho em aparelhos antigos).
 */
async function build() {
    const data = JSON.parse(await readFile(path.join(source, "data.json"), "utf8"));
    const messages = JSON.parse(await readFile(path.join(source, "messages.json"), "utf8"));
    const groups = messages.groups
        .filter((group) => GROUP_ICONS[group.order])
        .map((group) => ({ id: group.order, label: group.message.charAt(0).toUpperCase() + group.message.slice(1), icon: GROUP_ICONS[group.order] }));
    const emojis = data
        .filter((item) => item.group !== undefined && GROUP_ICONS[item.group] && item.version <= MAX_VERSION)
        .sort((a, b) => a.order - b.order)
        .map((item) => [item.emoji, item.label, item.group, (item.tags ?? []).slice(0, MAX_TAGS).join(" ")]);
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "pt-BR.json"), JSON.stringify({ groups, emojis }));
    console.log(`${emojis.length} emojis em ${groups.length} categorias`);
}

await build();
