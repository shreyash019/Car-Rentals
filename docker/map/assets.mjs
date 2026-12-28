// Prepares the style, icons and fonts for our own map. Files we already have are not downloaded again.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";

const OUT = "/work/assets";
const PUBLIC_URL = process.env.PUBLIC_URL;
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const FONTS_URL = "https://github.com/openmaptiles/fonts/releases/download/v2.0/noto-sans.zip";
const FONTS_SHA256 = "d117316544b43a5dde7ee761b36e17701e9f85574e181d76a74814240fdbaf34";
const CREDIT =
  '<a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

async function download(url, triesLeft = 3) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`the answer was ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    console.log(`Couldn't download ${url}: ${error.cause?.message ?? error.message}`);
    if (triesLeft <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return download(url, triesLeft - 1);
  }
}

async function prepareFonts() {
  if (existsSync(`${OUT}/fonts`)) return;
  console.log("Downloading the fonts (62 MB)");
  const zip = await download(FONTS_URL);
  if (createHash("sha256").update(zip).digest("hex") !== FONTS_SHA256) throw new Error("The font file has changed");
  writeFileSync("/tmp/fonts.zip", zip);
  // Renamed at the end, so a stopped download never looks finished.
  execFileSync("unzip", ["-q", "-o", "/tmp/fonts.zip", "-d", `${OUT}/fonts.part`]);
  renameSync(`${OUT}/fonts.part`, `${OUT}/fonts`);
}

async function prepareStyle() {
  if (existsSync(`${OUT}/style.json`)) return;
  console.log("Downloading the style and icons");
  const style = JSON.parse((await download(STYLE_URL)).toString());
  mkdirSync(`${OUT}/sprites`, { recursive: true });
  for (const end of [".json", ".png", "@2x.json", "@2x.png"]) {
    writeFileSync(`${OUT}/sprites/map${end}`, await download(style.sprite + end));
  }
  style.sprite = `${PUBLIC_URL}/sprites/map`;
  style.glyphs = `${PUBLIC_URL}/fonts/{fontstack}/{range}.pbf`;
  // publish.sh fills in MAP_FILE. The hill shading is left out: it shows only when you zoom far out.
  style.sources = {
    openmaptiles: { type: "vector", url: `pmtiles://${PUBLIC_URL}/MAP_FILE`, attribution: CREDIT },
  };
  style.layers = style.layers.filter((layer) => !layer.source || layer.source in style.sources);
  const text = JSON.stringify(style);
  if (text.includes("openfreemap.org")) throw new Error("The style still points to OpenFreeMap");
  writeFileSync(`${OUT}/style.json`, text);
}

mkdirSync(OUT, { recursive: true });
await prepareFonts();
await prepareStyle();
console.log("Style, icons and fonts are ready");
