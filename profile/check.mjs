import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const cardsDir = resolve(__dirname, "cards");
const config = JSON.parse(await readFile(resolve(__dirname, "config.json"), "utf8"));
const readme = await readFile(resolve(rootDir, "README.md"), "utf8");

const files = (await readdir(cardsDir)).filter((f) => f.endsWith(".svg")).sort();
assert.equal(files.length, 32, `Expected 32 SVGs, found ${files.length}`);

for (const file of files) {
  const svg = await readFile(resolve(cardsDir, file), "utf8");
  assert.ok(svg.startsWith("<svg ") && svg.trim().endsWith("</svg>"), `${file}: invalid root element`);
  const withoutNs = svg.replace('xmlns="http://www.w3.org/2000/svg"', "");
  assert.ok(!/<script|\bon\w+\s*=|:hover|https?:\/\//i.test(withoutNs), `${file}: forbidden script/hover/external URL`);
  assert.ok(svg.includes("@font-face") && svg.includes("data:font/woff2;base64,"), `${file}: missing subsetted woff2 font`);
  assert.ok(svg.includes("prefers-reduced-motion"), `${file}: missing reduced-motion rule`);
  const meta = await sharp(Buffer.from(svg)).metadata();
  assert.ok(meta.width > 0 && meta.height > 0, `${file}: failed SVG parse/rasterize`);
}

for (const p of config.projects) {
  assert.ok(readme.includes(p.url), `README missing project link ${p.url}`);
}
for (const l of config.links) {
  assert.ok(readme.includes(l.url), `README missing social link ${l.url}`);
}
assert.ok(readme.includes('width="100%"') && readme.includes('width="49%"') && readme.includes('width="23%"'));

console.log(`OK: ${files.length} SVG cards and README.md verified.`);
