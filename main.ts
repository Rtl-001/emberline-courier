import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const rootDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameSource = join(rootDir, "game");
const shotSource = join(rootDir, "screenshots");

if (!existsSync(join(gameSource, "index.html"))) {
  throw new Error("game/index.html is missing");
}

const shotNames = existsSync(shotSource)
  ? readdirSync(shotSource).filter((name) => /\.(png|jpe?g)$/i.test(name))
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shotNames.length}`);
}

mkdirSync(outputDir, { recursive: true });
cpSync(gameSource, join(outputDir, "game"), { recursive: true });
cpSync(shotSource, join(outputDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
