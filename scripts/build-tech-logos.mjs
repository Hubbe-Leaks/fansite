import { writeFile } from "node:fs/promises";
import path from "node:path";
import * as icons from "simple-icons";

const root = path.resolve(import.meta.dirname, "..");
const slugs = ["siHtml5", "siCss", "siTypescript", "siReact", "siNextdotjs", "siNodedotjs", "siSupabase", "siPostgresql", "siDocker", "siVercel", "siGit", "siGithub"];

/** Gera src/lib/techLogos.ts com os desenhos (path SVG) das tecnologias usadas no site, tirados do Simple Icons (licença CC0). */
async function build() {
    const logos = slugs.map((slug) => ({ name: icons[slug].title, path: icons[slug].path, color: `#${icons[slug].hex}` }));
    const body = `/** Logos das tecnologias usadas no site (Simple Icons, CC0). Gerado por scripts/build-tech-logos.mjs. */\nexport const TECH_LOGOS: { name: string; path: string; color: string }[] = ${JSON.stringify(logos, null, 4)};\n`;
    await writeFile(path.join(root, "src", "lib", "techLogos.ts"), body);
    console.log(`${logos.length} logos gerados`);
}

await build();
