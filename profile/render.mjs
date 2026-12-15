import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const cardsDir = resolve(__dirname, "cards");
const configPath = resolve(__dirname, "config.json");
const dataPath = resolve(__dirname, "data", "github.json");

const FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

const LINE_ICONS = {
  java: [
    "M17 8h1a4 4 0 0 1 0 8h-1",
    "M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z",
    "M6 2v2",
    "M10 2v2",
    "M14 2v2",
  ],
  sql: [
    "M4 6a8 3 0 1 0 16 0a8 3 0 1 0-16 0",
    "M4 6v6a8 3 0 0 0 16 0V6",
    "M4 12v6a8 3 0 0 0 16 0v-6",
  ],
  linkedin: [
    "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
    "M8 11v5",
    "M8 8v0.01",
    "M12 16v-5",
    "M16 16v-3a2 2 0 0 0-4 0",
  ],
  email: [
    "M3 6h18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z",
    "m22 7-10 6L2 7",
  ],
  code: [
    "m8 6-6 6 6 6",
    "m16 6 6 6-6 6",
    "m14 4-4 16",
  ],
};

const SIMPLE_ICON_MAP = (() => {
  const bySlug = new Map();
  for (const val of Object.values(simpleIcons)) {
    if (val && typeof val === "object" && val.slug && val.path) {
      bySlug.set(val.slug.toLowerCase(), val.path);
      bySlug.set(val.title.toLowerCase().replace(/[^a-z0-9]/g, ""), val.path);
    }
  }
  return bySlug;
})();

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/\./g, "dot")
    .replace(/\+/g, "plus")
    .replace(/[^a-z0-9]/g, "");
}

function renderIcon(name, x, y, size, color) {
  const key = slugify(name);
  const scale = (size / 24).toFixed(4);
  const siPath = SIMPLE_ICON_MAP.get(key);
  if (siPath) {
    return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="${siPath}" fill="${color}"/></g>`;
  }
  const linePaths = LINE_ICONS[key] || LINE_ICONS.code;
  const paths = linePaths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})">${paths}</g>`;
}

function wrapText(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function shortHash(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 7);
}

function seededUnit(seed) {
  const h = createHash("sha256").update(String(seed)).digest();
  return h.readUInt32BE(0) / 0xffffffff;
}

function formatDateRange(startStr, endStr) {
  if (!startStr || !endStr) return "";
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const s = new Date(startStr + "T00:00:00Z");
  const e = new Date(endStr + "T00:00:00Z");
  if (startStr === endStr) return fmt.format(s);
  const fmtShort = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return s.getUTCFullYear() === e.getUTCFullYear()
    ? `${fmtShort.format(s)} - ${fmt.format(e)}`
    : `${fmt.format(s)} - ${fmt.format(e)}`;
}

function createSampleData() {
  const today = new Date("2026-12-15T00:00:00Z");
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 364);
  while (start.getUTCDay() !== 0) {
    start.setUTCDate(start.getUTCDate() - 1);
  }

  const weeks = [];
  const cursor = new Date(start);
  let total = 0;

  for (let w = 0; w < 53; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      if (cursor > today) {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        continue;
      }
      const iso = cursor.toISOString().slice(0, 10);
      const r = seededUnit(`sample-${w}-${d}`);
      const inLongest = w >= 28 && w <= 31 && !(w === 28 && d < 2) && !(w === 31 && d > 4);
      const inCurrent = w === 52 && d <= today.getUTCDay();
      let count = 0;
      if (inLongest || inCurrent) {
        count = 2 + Math.floor(r * 7);
      } else if (r > 0.42) {
        count = Math.floor((r - 0.4) * 10);
      }
      total += count;
      days.push({
        date: iso,
        contributionCount: count,
        contributionLevel:
          count === 0 ? "NONE" : count < 2 ? "FIRST_QUARTILE" : count < 4 ? "SECOND_QUARTILE" : count < 7 ? "THIRD_QUARTILE" : "FOURTH_QUARTILE",
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    if (days.length) weeks.push({ contributionDays: days });
  }

  return {
    isSample: true,
    followers: 42,
    stats: {
      commits: 486,
      prs: 29,
      issues: 18,
      stars: 64,
      repos: 24,
    },
    contributions: { total, weeks },
    languages: [
      { name: "Python", size: 44000, pct: 44 },
      { name: "JavaScript", size: 28000, pct: 28 },
      { name: "TypeScript", size: 14000, pct: 14 },
      { name: "Java", size: 8000, pct: 8 },
      { name: "Other", size: 6000, pct: 6 },
    ],
  };
}

async function loadGithubData() {
  try {
    const raw = await readFile(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return createSampleData();
  }
}

async function loadPortraitGrid(config) {
  const imgPath = resolve(rootDir, config.avatar.path);
  const img = sharp(imgPath).grayscale();
  const meta = await img.metadata();
  const crop = config.avatar.crop || { left: 0.3, top: 0.14, size: 0.44 };
  const baseDim = Math.min(meta.width, meta.height);
  const size = Math.max(40, Math.round(baseDim * crop.size));
  const left = Math.max(0, Math.min(meta.width - size, Math.round(meta.width * crop.left)));
  const top = Math.max(0, Math.min(meta.height - size, Math.round(meta.height * crop.top)));

  const { data } = await img
    .extract({ left, top, width: size, height: size })
    .resize(40, 40, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bgThreshold = config.avatar.bgThreshold ?? 192;
  const isBg = new Uint8Array(1600);
  const queue = [];

  for (let x = 0; x < 40; x++) {
    queue.push(x, 39 * 40 + x);
  }
  for (let y = 0; y < 40; y++) {
    queue.push(y * 40, y * 40 + 39);
  }
  for (const idx of queue) {
    if (data[idx] >= bgThreshold) isBg[idx] = 1;
  }
  for (let head = 0; head < queue.length; head++) {
    const idx = queue[head];
    if (!isBg[idx]) continue;
    const x = idx % 40;
    const y = (idx / 40) | 0;
    const neighbors = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= 40 || ny < 0 || ny >= 40) continue;
      const nIdx = ny * 40 + nx;
      if (!isBg[nIdx] && data[nIdx] >= bgThreshold) {
        isBg[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }

  const fgVals = [];
  for (let i = 0; i < 1600; i++) {
    if (!isBg[i]) fgVals.push(data[i]);
  }
  fgVals.sort((a, b) => a - b);
  const low = fgVals[Math.floor(fgVals.length * 0.04)] ?? 15;
  const high = fgVals[Math.floor(fgVals.length * 0.96)] ?? 200;
  const span = Math.max(1, high - low);

  const cells = [];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const i = y * 40 + x;
      if (isBg[i]) {
        cells.push({ x, y, bg: true, shadeIndex: -1 });
      } else {
        const norm = Math.max(0, Math.min(1, (data[i] - low) / span));
        const brightBucket = Math.min(6, Math.floor(norm * 7));
        cells.push({ x, y, bg: false, brightBucket });
      }
    }
  }
  return cells;
}

class FontPack {
  constructor(regularBuf, boldBuf) {
    this.regularBuf = regularBuf;
    this.boldBuf = boldBuf;
  }

  async embedCss(regularText, boldText) {
    const uniq = (str) => Array.from(new Set(str + " ")).join("");
    const rules = [];
    if (regularText) {
      const sub = await subsetFont(this.regularBuf, uniq(regularText), { targetFormat: "woff2" });
      rules.push(
        `@font-face{font-family:'JetBrains Mono';font-weight:400;font-style:normal;src:url(data:font/woff2;base64,${sub.toString("base64")}) format('woff2');}`
      );
    }
    if (boldText) {
      const sub = await subsetFont(this.boldBuf, uniq(boldText), { targetFormat: "woff2" });
      rules.push(
        `@font-face{font-family:'JetBrains Mono';font-weight:700;font-style:normal;src:url(data:font/woff2;base64,${sub.toString("base64")}) format('woff2');}`
      );
    }
    return rules.join("");
  }
}

class SvgBuilder {
  constructor(width, height, label, theme, fontPack) {
    this.width = width;
    this.height = height;
    this.label = label;
    this.theme = theme;
    this.fontPack = fontPack;
    this.styles = [];
    this.body = [];
    this.regChars = [];
    this.boldChars = [];
  }

  addStyle(css) {
    this.styles.push(css);
  }

  add(svgMarkup) {
    this.body.push(svgMarkup);
  }

  text(content, attrs = {}) {
    const str = String(content);
    const weight = Number(attrs.fontWeight || 400);
    if (weight >= 600) {
      this.boldChars.push(str);
    } else {
      this.regChars.push(str);
    }
    const attrParts = [];
    if (attrs.x !== undefined) attrParts.push(`x="${attrs.x}"`);
    if (attrs.y !== undefined) attrParts.push(`y="${attrs.y}"`);
    if (attrs.fill) attrParts.push(`fill="${attrs.fill}"`);
    if (attrs.fontSize) attrParts.push(`font-size="${attrs.fontSize}"`);
    if (attrs.fontWeight) attrParts.push(`font-weight="${attrs.fontWeight}"`);
    if (attrs.textAnchor) attrParts.push(`text-anchor="${attrs.textAnchor}"`);
    if (attrs.className) attrParts.push(`class="${attrs.className}"`);
    if (attrs.style) attrParts.push(`style="${attrs.style}"`);
    return `<text ${attrParts.join(" ")}>${esc(str)}</text>`;
  }

  addCardFrame(rx = 16) {
    this.add(
      `<rect x="1" y="1" width="${this.width - 2}" height="${this.height - 2}" rx="${rx}" fill="${this.theme.card}" stroke="${this.theme.border}" stroke-width="1.5"/>`
    );
  }

  addSampleBadge() {
    const label = "Sample data";
    const w = 92;
    const x = this.width - w - 20;
    const y = 18;
    this.add(
      `<rect x="${x}" y="${y}" width="${w}" height="22" rx="6" fill="${this.theme.squares[0]}" stroke="${this.theme.border}" stroke-width="1"/>`
    );
    this.add(
      this.text(label, {
        x: x + w / 2,
        y: y + 15,
        fill: this.theme.secondaryText,
        fontSize: 11,
        fontWeight: 400,
        textAnchor: "middle",
      })
    );
  }

  async build() {
    const fontCss = await this.fontPack.embedCss(this.regChars.join(""), this.boldChars.join(""));
    const baseCss = `text{font-family:'JetBrains Mono',monospace;}`;
    const reducedCss = `@media(prefers-reduced-motion:reduce){*{animation:none !important;transition:none !important;}}`;
    const styleBlock = `<style>${fontCss}${baseCss}${this.styles.join("")}${reducedCss}</style>`;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.width} ${this.height}" width="${this.width}" height="${this.height}" role="img" aria-label="${esc(this.label)}">`,
      styleBlock,
      ...this.body,
      `</svg>`,
    ].join("");
  }
}

function buildNameGrid(name) {
  const letters = String(name).toUpperCase().split("");
  const glyphCols = [];
  letters.forEach((ch, idx) => {
    const glyph = FONT_5X7[ch] || FONT_5X7[" "];
    const w = glyph[0].length;
    for (let c = 0; c < w; c++) {
      const col = [];
      for (let r = 0; r < 7; r++) {
        col.push(glyph[r][c] === "1");
      }
      glyphCols.push(col);
    }
    if (idx < letters.length - 1) {
      glyphCols.push(new Array(7).fill(false));
    }
  });

  const padX = 2;
  const padY = 2;
  const cols = glyphCols.length + padX * 2;
  const rows = 7 + padY * 2;
  const cells = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gr = r - padY;
      const gc = c - padX;
      const isLit = gr >= 0 && gr < 7 && gc >= 0 && gc < glyphCols.length && glyphCols[gc][gr];
      const rnd = seededUnit(`hdr-${c}-${r}`);
      const initLevel = rnd < 0.45 ? 0 : rnd < 0.72 ? 1 : rnd < 0.9 ? 2 : 3;
      cells.push({ c, r, isLit, initLevel });
    }
  }
  return { cols, rows, cells };
}

async function renderHeaderCard(config, theme, mode, portraitCells, fontPack) {
  const svg = new SvgBuilder(1280, 420, `${config.name} - ${config.role}`, theme, fontPack);
  svg.addCardFrame();

  const buckets = 24;
  svg.addStyle(`
    @keyframes popCell{
      0%,2%{opacity:0;transform:scale(0.35);}
      9%,88%{opacity:1;transform:scale(1);}
      95%,100%{opacity:0;transform:scale(0.35);}
    }
    @keyframes fadeRole{
      0%,14%{opacity:0;transform:translateY(6px);}
      22%,88%{opacity:1;transform:translateY(0);}
      95%,100%{opacity:0;transform:translateY(4px);}
    }
    .pc{transform-box:fill-box;transform-origin:center;animation:popCell 13s ease both infinite;}
    .hr{animation:fadeRole 13s ease both infinite;}
  `);
  for (let b = 0; b < buckets; b++) {
    svg.addStyle(`.pb${b}{animation-delay:${(b * 0.045).toFixed(3)}s;}`);
  }

  // Left 40x40 portrait
  const pX = 34;
  const pY = 31;
  const pStep = 9;
  const pSize = 7.4;
  const pRects = [];
  for (const cell of portraitCells) {
    let fill = theme.squares[0];
    if (!cell.bg) {
      const shadeIdx = mode === "light" ? 6 - cell.brightBucket : cell.brightBucket;
      fill = theme.portraitShades[shadeIdx];
    }
    const bucket = Math.min(buckets - 1, Math.floor(((cell.x + cell.y) / 78) * buckets));
    pRects.push(
      `<rect class="pc pb${bucket}" x="${(pX + cell.x * pStep).toFixed(1)}" y="${(pY + cell.y * pStep).toFixed(1)}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}"/>`
    );
  }
  svg.add(`<g aria-label="Portrait mosaic">${pRects.join("")}</g>`);

  // Right 5x7 name grid
  const { cols, rows, cells } = buildNameGrid(config.name);
  const gX = 434;
  const gY = 44;
  const step = Math.min(20, Math.floor(808 / cols));
  const sq = Math.max(10, step - 3.5);
  const gridWidth = cols * step - 3.5;

  for (let c = 0; c < cols; c++) {
    const tLit = 6 + (c / cols) * 13; // 6%..19%
    const tSweep = 20 + (c / cols) * 8; // 20%..28%
    svg.addStyle(`
      @keyframes revealC${c}{
        0%,${(tLit - 2).toFixed(1)}%{opacity:0;}
        ${tLit.toFixed(1)}%,89%{opacity:1;}
        95%,100%{opacity:0;}
      }
      @keyframes sweepC${c}{
        0%,${(tSweep - 2).toFixed(1)}%{opacity:0;}
        ${tSweep.toFixed(1)}%{opacity:0.55;}
        ${(tSweep + 4).toFixed(1)}%,100%{opacity:0;}
      }
      .rv${c}{animation:revealC${c} 13s linear infinite;}
      .sw${c}{animation:sweepC${c} 13s linear infinite;}
    `);
  }

  const sweepColor = mode === "dark" ? "#ECFDF5" : "#A7F3D0";
  const nameRects = [];
  for (const cell of cells) {
    const x = gX + cell.c * step;
    const y = gY + cell.r * step;
    const initColor = theme.squares[cell.initLevel];
    const finalColor = cell.isLit ? theme.squares[4] : theme.squares[0];
    nameRects.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${initColor}"/>`);
    nameRects.push(`<rect class="rv${cell.c}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${finalColor}"/>`);
    if (cell.isLit) {
      nameRects.push(
        `<rect class="sw${cell.c}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${sweepColor}" opacity="0"/>`
      );
    }
  }
  svg.add(`<g aria-label="${esc(config.name)}">${nameRects.join("")}</g>`);

  // Role and location underneath
  const textY = gY + rows * step + 34;
  const roleLines = wrapText(config.role, 64);
  roleLines.slice(0, 2).forEach((line, idx) => {
    svg.add(
      svg.text(line, {
        x: gX,
        y: textY + idx * 26,
        fill: theme.text,
        fontSize: 17,
        fontWeight: 700,
        className: "hr",
      })
    );
  });

  const locY = textY + roleLines.slice(0, 2).length * 26 + 14;
  svg.add(
    `<g class="hr"><rect x="${gX}" y="${locY - 12}" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>` +
      svg.text(config.location, {
        x: gX + 22,
        y: locY - 1,
        fill: theme.secondaryText,
        fontSize: 14,
        fontWeight: 400,
      }) +
      svg.text(`@${config.username}`, {
        x: gX + gridWidth,
        y: locY - 1,
        fill: theme.squares[3],
        fontSize: 14,
        fontWeight: 700,
        textAnchor: "end",
      }) +
      `</g>`
  );

  return svg.build();
}

async function renderAboutCard(config, theme, fontPack) {
  const entries = config.about.map((item, idx) => ({
    ...item,
    hash: shortHash(`${item.message}|${item.date}`),
    lines: wrapText(item.message, idx === 0 ? 80 : 92),
  }));

  const rowHeights = entries.map((e) => 22 + e.lines.length * 22 + 16);
  const startY = 74;
  const totalHeight = startY + rowHeights.reduce((a, b) => a + b, 0) + 18;

  const svg = new SvgBuilder(1280, totalHeight, "About - git log", theme, fontPack);
  svg.addCardFrame();

  // Compute node Y centers
  const nodeYs = [];
  let cy = startY;
  for (let i = 0; i < entries.length; i++) {
    nodeYs.push(cy + 14);
    cy += rowHeights[i];
  }
  const lineTop = nodeYs[0];
  const lineLen = Math.max(1, nodeYs[nodeYs.length - 1] - lineTop);

  svg.addStyle(`
    @keyframes drawBranch{
      0%,2%{stroke-dashoffset:${lineLen};}
      22%,90%{stroke-dashoffset:0;}
      96%,100%{stroke-dashoffset:${lineLen};}
    }
    @keyframes popRow{
      0%,2%{opacity:0;transform:translateX(-10px);}
      9%,90%{opacity:1;transform:translateX(0);}
      96%,100%{opacity:0;transform:translateX(-6px);}
    }
    .branch{stroke-dasharray:${lineLen};stroke-dashoffset:0;animation:drawBranch 12s ease both infinite;}
    .crow{animation:popRow 12s ease both infinite;}
  `);
  for (let i = 0; i < entries.length; i++) {
    svg.addStyle(`.cr${i}{animation-delay:${(i * 0.48).toFixed(2)}s;}`);
  }

  // Header strip
  svg.add(`<rect x="28" y="24" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text("git log --graph --oneline", {
      x: 50,
      y: 35,
      fill: theme.secondaryText,
      fontSize: 13,
      fontWeight: 700,
    })
  );
  svg.add(
    svg.text("main", {
      x: 1248,
      y: 35,
      fill: theme.squares[3],
      fontSize: 13,
      fontWeight: 700,
      textAnchor: "end",
    })
  );
  svg.add(`<line x1="28" y1="50" x2="1252" y2="50" stroke="${theme.border}" stroke-width="1"/>`);

  // Branch vertical line
  const branchX = 48;
  svg.add(
    `<line class="branch" x1="${branchX}" y1="${lineTop}" x2="${branchX}" y2="${nodeYs[nodeYs.length - 1]}" stroke="${theme.squares[2]}" stroke-width="3" stroke-linecap="round"/>`
  );

  // Commit rows
  cy = startY;
  entries.forEach((entry, idx) => {
    const ny = nodeYs[idx];
    const sqColor = theme.squares[Math.max(1, 4 - idx)];
    const parts = [];
    parts.push(`<rect x="${branchX - 7}" y="${ny - 7}" width="14" height="14" rx="3.5" fill="${sqColor}" stroke="${theme.card}" stroke-width="2"/>`);
    parts.push(
      svg.text(entry.hash, {
        x: 78,
        y: ny + 4,
        fill: theme.squares[3],
        fontSize: 14,
        fontWeight: 700,
      })
    );

    const msgX = idx === 0 ? 278 : 156;
    if (idx === 0) {
      parts.push(
        svg.text("(HEAD -> main)", {
          x: 156,
          y: ny + 4,
          fill: theme.squares[4],
          fontSize: 13,
          fontWeight: 700,
        })
      );
    }

    entry.lines.forEach((line, li) => {
      parts.push(
        svg.text(line, {
          x: li === 0 ? msgX : 156,
          y: ny + 4 + li * 22,
          fill: theme.text,
          fontSize: 14,
          fontWeight: 400,
        })
      );
    });

    const dateW = Math.max(70, entry.date.length * 9 + 20);
    const dateX = 1248 - dateW;
    parts.push(
      `<rect x="${dateX}" y="${ny - 11}" width="${dateW}" height="22" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>`
    );
    parts.push(
      svg.text(entry.date, {
        x: dateX + dateW / 2,
        y: ny + 4,
        fill: theme.secondaryText,
        fontSize: 12,
        fontWeight: 400,
        textAnchor: "middle",
      })
    );

    svg.add(`<g class="crow cr${idx}">${parts.join("")}</g>`);
    cy += rowHeights[idx];
  });

  return svg.build();
}

async function renderStackCard(config, theme, fontPack) {
  const cols = 8;
  const rows = Math.ceil(config.stack.length / cols);
  const tile = 136;
  const gap = 16;
  const gridW = cols * tile + (cols - 1) * gap;
  const startX = Math.round((1280 - gridW) / 2);
  const startY = 66;
  const height = startY + rows * tile + (rows - 1) * gap + 30;

  const svg = new SvgBuilder(1280, height, "Tech Stack", theme, fontPack);
  svg.addCardFrame();

  svg.addStyle(`
    @keyframes flipTile{
      0%,2%{opacity:0;transform:scaleX(0.06) scaleY(0.9);}
      10%,90%{opacity:1;transform:scaleX(1) scaleY(1);}
      96%,100%{opacity:0;transform:scaleX(0.06) scaleY(0.9);}
    }
    .st{transform-box:fill-box;transform-origin:center;animation:flipTile 12s cubic-bezier(0.22,1,0.36,1) both infinite;}
  `);
  for (let i = 0; i < config.stack.length; i++) {
    svg.addStyle(`.st${i}{animation-delay:${(i * 0.13).toFixed(2)}s;}`);
  }

  svg.add(`<rect x="28" y="24" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text("ls ./stack", {
      x: 50,
      y: 35,
      fill: theme.secondaryText,
      fontSize: 13,
      fontWeight: 700,
    })
  );
  svg.add(
    svg.text(`${config.stack.length} technologies`, {
      x: 1248,
      y: 35,
      fill: theme.secondaryText,
      fontSize: 12,
      fontWeight: 400,
      textAnchor: "end",
    })
  );

  config.stack.forEach((item, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tile + gap);
    const y = startY + r * (tile + gap);
    const iconColor = theme.squares[4];

    const tileSvg = [
      `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>`,
      `<rect x="${x + 10}" y="${y + 10}" width="8" height="8" rx="2" fill="${theme.squares[2]}"/>`,
      renderIcon(item, x + tile / 2 - 21, y + 32, 42, iconColor),
      svg.text(item, {
        x: x + tile / 2,
        y: y + tile - 22,
        fill: theme.text,
        fontSize: item.length > 10 ? 11.5 : 13,
        fontWeight: 700,
        textAnchor: "middle",
      }),
    ].join("");
    svg.add(`<g class="st st${idx}">${tileSvg}</g>`);
  });

  return svg.build();
}

async function renderStatsCard(data, theme, fontPack) {
  const svg = new SvgBuilder(630, 360, "GitHub Stats", theme, fontPack);
  svg.addCardFrame();

  svg.add(`<rect x="26" y="22" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text("STATS", {
      x: 46,
      y: 33,
      fill: theme.secondaryText,
      fontSize: 13,
      fontWeight: 700,
    })
  );
  if (data.isSample) {
    svg.addSampleBadge();
  } else {
    svg.add(
      svg.text(`${data.followers} followers`, {
        x: 604,
        y: 33,
        fill: theme.secondaryText,
        fontSize: 12,
        fontWeight: 400,
        textAnchor: "end",
      })
    );
  }

  const metrics = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Issues", value: data.stats.issues },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxBlocks = 10;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const blockSize = 18;
  const blockGap = 4;
  const stepY = blockSize + blockGap;
  const baseY = 304;
  const colStarts = [82, 198, 314, 430, 546];

  svg.addStyle(`
    @keyframes dropBlock{
      0%,2%{opacity:0;transform:translateY(-26px) scale(0.85);}
      9%,90%{opacity:1;transform:translateY(0) scale(1);}
      96%,100%{opacity:0;transform:translateY(8px) scale(0.85);}
    }
    @keyframes popCount{
      0%,10%{opacity:0;transform:translateY(-8px);}
      18%,90%{opacity:1;transform:translateY(0);}
      96%,100%{opacity:0;transform:translateY(-4px);}
    }
    .blk{transform-box:fill-box;transform-origin:center;animation:dropBlock 12s cubic-bezier(0.22,1,0.36,1) both infinite;}
    .cnt{animation:popCount 12s ease both infinite;}
  `);

  for (let d = 0; d < 25; d++) {
    svg.addStyle(`.bd${d}{animation-delay:${(d * 0.08).toFixed(2)}s;}`);
  }

  metrics.forEach((m, cIdx) => {
    const cx = colStarts[cIdx];
    const blocks =
      m.value <= 0
        ? 0
        : Math.min(maxBlocks, Math.max(1, Math.round(1 + (Math.log10(m.value + 1) / Math.log10(maxVal + 1)) * (maxBlocks - 1))));

    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * stepY;
      const shadeIdx = Math.min(4, 1 + Math.floor((b / Math.max(1, maxBlocks - 1)) * 3.5));
      const delayIdx = Math.min(24, cIdx * 3 + b);
      svg.add(
        `<rect class="blk bd${delayIdx}" x="${cx - blockSize / 2}" y="${y}" width="${blockSize}" height="${blockSize}" rx="4" fill="${theme.squares[shadeIdx]}"/>`
      );
    }

    const numY = baseY - Math.max(1, blocks) * stepY - 12;
    const delayIdx = Math.min(24, cIdx * 3 + blocks);
    svg.add(
      svg.text(String(m.value), {
        x: cx,
        y: numY,
        fill: theme.text,
        fontSize: 15,
        fontWeight: 700,
        textAnchor: "middle",
        className: `cnt bd${delayIdx}`,
      })
    );
    svg.add(
      svg.text(m.label, {
        x: cx,
        y: 332,
        fill: theme.secondaryText,
        fontSize: 12.5,
        fontWeight: 400,
        textAnchor: "middle",
      })
    );
  });

  return svg.build();
}

function allocateHundredSquares(languages) {
  const top = languages.slice(0, 4);
  const restSize = languages.slice(4).reduce((s, l) => s + l.size, 0);
  const items = [...top];
  if (restSize > 0) {
    items.push({ name: "Other", size: restSize });
  }
  const total = items.reduce((s, l) => s + l.size, 0);
  if (total <= 0) {
    return [{ name: "None", pct: 100, count: 100 }];
  }

  const raw = items.map((item) => {
    const exact = (item.size / total) * 100;
    return {
      name: item.name,
      exact,
      count: Math.floor(exact),
      rem: exact - Math.floor(exact),
    };
  });

  let assigned = raw.reduce((s, r) => s + r.count, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem);
  for (let i = 0; assigned < 100 && i < byRem.length; i++) {
    byRem[i].count += 1;
    assigned += 1;
  }

  return raw.filter((r) => r.count > 0).map((r) => ({ name: r.name, pct: Math.round(r.exact) || r.count, count: r.count }));
}

async function renderLanguagesCard(data, theme, mode, fontPack) {
  const svg = new SvgBuilder(630, 360, "Languages", theme, fontPack);
  svg.addCardFrame();

  svg.add(`<rect x="26" y="22" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text("LANGUAGES (1% / SQ)", {
      x: 46,
      y: 33,
      fill: theme.secondaryText,
      fontSize: 13,
      fontWeight: 700,
    })
  );
  if (data.isSample) svg.addSampleBadge();

  const palette =
    mode === "light"
      ? [theme.squares[4], theme.squares[3], theme.squares[2], theme.squares[1], theme.squares[0]]
      : [theme.squares[4], theme.squares[3], theme.squares[2], theme.squares[1], "#1B3F30"];

  const buckets = allocateHundredSquares(data.languages);
  const gridColors = [];
  buckets.forEach((lang, idx) => {
    const color = palette[idx % palette.length];
    lang.color = color;
    for (let k = 0; k < lang.count; k++) gridColors.push(color);
  });

  svg.addStyle(`
    @keyframes fillSq{
      0%,2%{opacity:0;transform:scale(0.35);}
      7%,90%{opacity:1;transform:scale(1);}
      96%,100%{opacity:0;transform:scale(0.35);}
    }
    .lq{transform-box:fill-box;transform-origin:center;animation:fillSq 12s ease both infinite;}
  `);
  for (let g = 0; g < 25; g++) {
    svg.addStyle(`.lg${g}{animation-delay:${(g * 0.095).toFixed(3)}s;}`);
  }

  const gx = 34;
  const gy = 76;
  const sq = 20;
  const gap = 4;
  for (let i = 0; i < 100; i++) {
    const row = Math.floor(i / 10);
    const col = i % 10;
    const grp = Math.min(24, Math.floor(i / 4));
    svg.add(
      `<rect class="lq lg${grp}" x="${gx + col * (sq + gap)}" y="${gy + row * (sq + gap)}" width="${sq}" height="${sq}" rx="4" fill="${gridColors[i] || theme.squares[0]}"/>`
    );
  }

  // Legend on right
  const lx = 314;
  const ly = 96;
  buckets.forEach((lang, idx) => {
    const y = ly + idx * 46;
    svg.add(`<rect x="${lx}" y="${y}" width="18" height="18" rx="4" fill="${lang.color}"/>`);
    svg.add(
      svg.text(lang.name, {
        x: lx + 30,
        y: y + 14,
        fill: theme.text,
        fontSize: 15,
        fontWeight: 700,
      })
    );
    svg.add(
      svg.text(`${lang.count}%`, {
        x: 594,
        y: y + 14,
        fill: theme.secondaryText,
        fontSize: 14,
        fontWeight: 400,
        textAnchor: "end",
      })
    );
  });

  return svg.build();
}

function computeStreaks(weeks) {
  const days = [];
  for (const w of weeks) {
    for (const d of w.contributionDays || []) {
      days.push(d);
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));

  let best = { count: 0, start: null, end: null, dates: new Set() };
  let run = { count: 0, start: null, end: null, dates: [] };

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (run.count === 0) run.start = day.date;
      run.count += 1;
      run.end = day.date;
      run.dates.push(day.date);
      if (run.count >= best.count) {
        best = { count: run.count, start: run.start, end: run.end, dates: new Set(run.dates) };
      }
    } else {
      run = { count: 0, start: null, end: null, dates: [] };
    }
  }

  // Current streak: walk backwards from the last day (allowing today to be 0 if yesterday was active)
  let current = { count: 0, start: null, end: null };
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) {
    i -= 1;
  }
  if (i >= 0 && days[i].contributionCount > 0) {
    current.end = days[i].date;
    while (i >= 0 && days[i].contributionCount > 0) {
      current.count += 1;
      current.start = days[i].date;
      i -= 1;
    }
  }

  return { days, longest: best, current };
}

function levelFromCount(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

async function renderStreakCard(data, theme, mode, fontPack) {
  const svg = new SvgBuilder(1280, 300, "Contribution Streak", theme, fontPack);
  svg.addCardFrame();

  svg.add(`<rect x="28" y="22" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text("CONTRIBUTION STREAK", {
      x: 50,
      y: 33,
      fill: theme.secondaryText,
      fontSize: 13,
      fontWeight: 700,
    })
  );
  if (data.isSample) svg.addSampleBadge();

  const weeks = data.contributions.weeks || [];
  const { days, longest, current } = computeStreaks(weeks);
  const longestOrder = Array.from(longest.dates).sort();
  const longestIndexMap = new Map(longestOrder.map((d, idx) => [d, idx]));
  const longestHighlight = mode === "dark" ? "#A7F3D0" : "#047857";

  svg.addStyle(`
    @keyframes yearPop{
      0%,1%{opacity:0;transform:scale(0.4);}
      6%,91%{opacity:1;transform:scale(1);}
      96%,100%{opacity:0;transform:scale(0.4);}
    }
    .yp{transform-box:fill-box;transform-origin:center;animation:yearPop 14s ease both infinite;}
  `);

  const weekBuckets = 18;
  for (let b = 0; b < weekBuckets; b++) {
    svg.addStyle(`.wb${b}{animation-delay:${(b * 0.08).toFixed(2)}s;}`);
  }

  const streakSteps = Math.max(1, Math.min(24, longestOrder.length));
  for (let s = 0; s < streakSteps; s++) {
    const tOn = 14 + (s / streakSteps) * 18; // 14%..32%
    svg.addStyle(`
      @keyframes ls${s}{
        0%,${(tOn - 1).toFixed(1)}%{opacity:0;transform:scale(0.6);}
        ${tOn.toFixed(1)}%,${(tOn + 2).toFixed(1)}%{opacity:1;transform:scale(1.22);}
        ${(tOn + 3.5).toFixed(1)}%,91%{opacity:1;transform:scale(1);}
        96%,100%{opacity:0;transform:scale(0.4);}
      }
      .lsd${s}{transform-box:fill-box;transform-origin:center;animation:ls${s} 14s ease both infinite;}
    `);
  }

  const gx = 68;
  const gy = 86;
  const step = 15;
  const sq = 12;
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let lastMonth = -1;

  weeks.forEach((week, wIdx) => {
    const firstDay = week.contributionDays?.[0];
    if (firstDay) {
      const m = new Date(firstDay.date + "T00:00:00Z").getUTCMonth();
      if (m !== lastMonth && wIdx < weeks.length - 1) {
        svg.add(
          svg.text(monthNames[m], {
            x: gx + wIdx * step,
            y: gy - 12,
            fill: theme.secondaryText,
            fontSize: 11,
            fontWeight: 400,
          })
        );
        lastMonth = m;
      }
    }

    const wBucket = Math.min(weekBuckets - 1, Math.floor((wIdx / Math.max(1, weeks.length)) * weekBuckets));
    for (const day of week.contributionDays || []) {
      const dow = new Date(day.date + "T00:00:00Z").getUTCDay();
      const lvl = levelFromCount(day.contributionCount);
      const baseColor = theme.squares[lvl];
      const x = gx + wIdx * step;
      const y = gy + dow * step;

      svg.add(
        `<rect class="yp wb${wBucket}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${baseColor}"/>`
      );
      const lIdx = longestIndexMap.get(day.date);
      if (lIdx !== undefined) {
        const sBucket = Math.min(streakSteps - 1, Math.floor((lIdx / Math.max(1, longestOrder.length)) * streakSteps));
        svg.add(
          `<rect class="lsd${sBucket}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${longestHighlight}"/>`
        );
      }
    }
  });

  // Weekday labels
  [
    [1, "Mon"],
    [3, "Wed"],
    [5, "Fri"],
  ].forEach(([row, lbl]) => {
    svg.add(
      svg.text(lbl, {
        x: 30,
        y: gy + row * step + 10,
        fill: theme.secondaryText,
        fontSize: 11,
        fontWeight: 400,
      })
    );
  });

  // Legend below graph
  const legY = gy + 7 * step + 34;
  svg.add(
    svg.text("Less", {
      x: gx,
      y: legY + 10,
      fill: theme.secondaryText,
      fontSize: 11,
      fontWeight: 400,
    })
  );
  theme.squares.forEach((c, idx) => {
    svg.add(`<rect x="${gx + 36 + idx * 16}" y="${legY}" width="12" height="12" rx="2.5" fill="${c}"/>`);
  });
  svg.add(
    svg.text("More", {
      x: gx + 36 + 5 * 16 + 6,
      y: legY + 10,
      fill: theme.secondaryText,
      fontSize: 11,
      fontWeight: 400,
    })
  );
  svg.add(`<rect x="${gx + 210}" y="${legY}" width="12" height="12" rx="2.5" fill="${longestHighlight}"/>`);
  svg.add(
    svg.text("Longest streak", {
      x: gx + 228,
      y: legY + 10,
      fill: theme.secondaryText,
      fontSize: 11,
      fontWeight: 400,
    })
  );

  // Right-side summary boxes beside the graph
  const panelX = 892;
  const panelW = 360;
  const firstDate = days[0]?.date;
  const lastDate = days[days.length - 1]?.date;
  const statBoxes = [
    {
      title: "Total Contributions",
      value: String(data.contributions.total),
      sub: formatDateRange(firstDate, lastDate) || "Past year",
    },
    {
      title: "Current Streak",
      value: `${current.count} days`,
      sub: current.count > 0 ? formatDateRange(current.start, current.end) : "No active streak",
    },
    {
      title: "Longest Streak",
      value: `${longest.count} days`,
      sub: longest.count > 0 ? formatDateRange(longest.start, longest.end) : "-",
    },
  ];

  statBoxes.forEach((box, idx) => {
    const by = 56 + idx * 74;
    svg.add(
      `<rect x="${panelX}" y="${by}" width="${panelW}" height="62" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>`
    );
    svg.add(`<rect x="${panelX + 14}" y="${by + 16}" width="8" height="30" rx="2.5" fill="${theme.squares[idx === 2 ? 4 : 3]}"/>`);
    svg.add(
      svg.text(box.title, {
        x: panelX + 34,
        y: by + 24,
        fill: theme.secondaryText,
        fontSize: 12,
        fontWeight: 400,
      })
    );
    svg.add(
      svg.text(box.sub, {
        x: panelX + 34,
        y: by + 44,
        fill: theme.secondaryText,
        fontSize: 11,
        fontWeight: 400,
      })
    );
    svg.add(
      svg.text(box.value, {
        x: panelX + panelW - 16,
        y: by + 36,
        fill: theme.text,
        fontSize: 18,
        fontWeight: 700,
        textAnchor: "end",
      })
    );
  });

  return svg.build();
}

async function renderProjectsHeadingCard(config, theme, fontPack) {
  const svg = new SvgBuilder(1280, 74, "Projects Heading", theme, fontPack);
  svg.addCardFrame(14);

  svg.addStyle(`
    @keyframes barPulse{
      0%,3%{opacity:0.25;transform:scale(0.6);}
      12%,88%{opacity:1;transform:scale(1);}
      95%,100%{opacity:0.25;transform:scale(0.6);}
    }
    .hb{transform-box:fill-box;transform-origin:center;animation:barPulse 10s ease both infinite;}
  `);
  for (let i = 0; i < 6; i++) {
    svg.addStyle(`.hb${i}{animation-delay:${(i * 0.1).toFixed(2)}s;}`);
    svg.add(
      `<rect class="hb hb${i}" x="${28 + i * 16}" y="31" width="12" height="12" rx="3" fill="${theme.squares[Math.min(4, Math.max(1, i))]}"/>`
    );
  }

  svg.add(
    svg.text("PROJECTS", {
      x: 136,
      y: 43,
      fill: theme.text,
      fontSize: 17,
      fontWeight: 700,
    })
  );
  svg.add(
    svg.text(`${config.projects.length} featured repositories`, {
      x: 1248,
      y: 42,
      fill: theme.secondaryText,
      fontSize: 13,
      fontWeight: 400,
      textAnchor: "end",
    })
  );

  return svg.build();
}

async function renderProjectCard(project, index, theme, fontPack) {
  const svg = new SvgBuilder(630, 236, `${project.name} project`, theme, fontPack);
  svg.addCardFrame();

  svg.addStyle(`
    @keyframes projRipple{
      0%,2%{opacity:0;transform:translateY(6px) scale(0.85);}
      10%,90%{opacity:1;transform:translateY(0) scale(1);}
      96%,100%{opacity:0;transform:translateY(4px) scale(0.85);}
    }
    .pj{transform-box:fill-box;transform-origin:center;animation:projRipple 11s ease both infinite;}
    .pjd0{animation-delay:${(index * 0.12).toFixed(2)}s;}
    .pjd1{animation-delay:${(0.18 + index * 0.12).toFixed(2)}s;}
    .pjd2{animation-delay:${(0.36 + index * 0.12).toFixed(2)}s;}
  `);

  // Top decorative 3x2 mini square pattern
  for (let c = 0; c < 4; c++) {
    const shade = theme.squares[1 + ((c + index) % 4)];
    svg.add(`<rect class="pj pjd0" x="${532 + c * 18}" y="24" width="14" height="14" rx="3" fill="${shade}"/>`);
  }

  svg.add(`<rect class="pj pjd0" x="28" y="26" width="14" height="14" rx="3.5" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text(project.name, {
      x: 52,
      y: 39,
      fill: theme.text,
      fontSize: 19,
      fontWeight: 700,
      className: "pj pjd0",
    })
  );

  const descLines = wrapText(project.description, 64);
  descLines.slice(0, 3).forEach((line, li) => {
    svg.add(
      svg.text(line, {
        x: 28,
        y: 84 + li * 25,
        fill: theme.secondaryText,
        fontSize: 14,
        fontWeight: 400,
        className: "pj pjd1",
      })
    );
  });

  // Footer: language dot + tags
  const footY = 194;
  svg.add(`<rect class="pj pjd2" x="28" y="${footY - 11}" width="12" height="12" rx="6" fill="${theme.squares[4]}"/>`);
  svg.add(
    svg.text(project.language, {
      x: 48,
      y: footY,
      fill: theme.text,
      fontSize: 13,
      fontWeight: 700,
      className: "pj pjd2",
    })
  );

  let tagX = 602;
  for (let i = project.tags.length - 1; i >= 0; i--) {
    const tag = project.tags[i];
    const tw = Math.max(46, tag.length * 8 + 20);
    tagX -= tw;
    svg.add(
      `<g class="pj pjd2"><rect x="${tagX}" y="${footY - 17}" width="${tw}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>` +
        svg.text(tag, {
          x: tagX + tw / 2,
          y: footY - 1,
          fill: theme.secondaryText,
          fontSize: 11.5,
          fontWeight: 400,
          textAnchor: "middle",
        }) +
        `</g>`
    );
    tagX -= 8;
  }

  return svg.build();
}

async function renderLinkCard(link, index, theme, fontPack) {
  const svg = new SvgBuilder(300, 96, `${link.label} - ${link.handle}`, theme, fontPack);
  svg.addCardFrame(14);

  svg.addStyle(`
    @keyframes btnIn{
      0%,2%{opacity:0;transform:scale(0.86);}
      11%,90%{opacity:1;transform:scale(1);}
      96%,100%{opacity:0;transform:scale(0.86);}
    }
    .lk{transform-box:fill-box;transform-origin:center;animation:btnIn 10s ease both infinite;}
    .lkd{animation-delay:${(index * 0.14).toFixed(2)}s;}
  `);

  svg.add(
    `<g class="lk lkd">` +
      `<rect x="18" y="20" width="56" height="56" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>` +
      renderIcon(link.icon || link.label, 31, 33, 30, theme.squares[4]) +
      `</g>`
  );

  svg.add(
    svg.text(link.label, {
      x: 88,
      y: 44,
      fill: theme.text,
      fontSize: 16,
      fontWeight: 700,
      className: "lk lkd",
    })
  );
  svg.add(
    svg.text(link.handle, {
      x: 88,
      y: 66,
      fill: theme.secondaryText,
      fontSize: link.handle.length > 20 ? 11.2 : 12.5,
      fontWeight: 400,
      className: "lk lkd",
    })
  );

  return svg.build();
}

async function renderFooterCard(theme, fontPack) {
  const svg = new SvgBuilder(1280, 108, "git push origin main - Everything up-to-date", theme, fontPack);
  svg.addCardFrame(14);

  const count = 26;
  svg.addStyle(`
    @keyframes pushSq{
      0%,2%{opacity:0.22;transform:scale(0.65);}
      8%,90%{opacity:1;transform:scale(1);}
      96%,100%{opacity:0.22;transform:scale(0.65);}
    }
    @keyframes upToDate{
      0%,22%{opacity:0;transform:translateX(-8px);}
      28%,90%{opacity:1;transform:translateX(0);}
      96%,100%{opacity:0;transform:translateX(-6px);}
    }
    .fq{transform-box:fill-box;transform-origin:center;animation:pushSq 10s ease both infinite;}
    .ft{animation:upToDate 10s ease both infinite;}
  `);
  for (let i = 0; i < count; i++) {
    svg.addStyle(`.fq${i}{animation-delay:${(i * 0.08).toFixed(2)}s;}`);
  }

  svg.add(`<rect x="28" y="47" width="12" height="12" rx="3" fill="${theme.squares[3]}"/>`);
  svg.add(
    svg.text("git push origin main", {
      x: 50,
      y: 59,
      fill: theme.text,
      fontSize: 15,
      fontWeight: 700,
    })
  );

  const barX = 326;
  const step = 22;
  for (let i = 0; i < count; i++) {
    const shade = theme.squares[1 + Math.floor((i / (count - 1)) * 3.9)];
    svg.add(
      `<rect class="fq fq${i}" x="${barX + i * step}" y="45" width="16" height="16" rx="4" fill="${shade}"/>`
    );
  }

  svg.add(
    `<g class="ft">` +
      `<rect x="944" y="45" width="16" height="16" rx="4" fill="${theme.squares[4]}"/>` +
      `<path d="M948 53l3 3 5-6" fill="none" stroke="${theme.card}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
      svg.text("Everything up-to-date", {
        x: 970,
        y: 59,
        fill: theme.squares[4],
        fontSize: 15,
        fontWeight: 700,
      }) +
      `</g>`
  );

  return svg.build();
}

function buildPicture(name, width, alt) {
  return [
    `<picture>`,
    `<source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg">`,
    `<source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg">`,
    `<img src="./profile/cards/${name}-light.svg" width="${width}" alt="${esc(alt)}">`,
    `</picture>`,
  ].join("");
}

function generateReadme(config) {
  const projLinks = config.projects.map(
    (p) =>
      `<a href="${esc(p.url)}">${buildPicture(`project-${slugify(p.name)}`, "49%", `${p.name} - ${p.description}`)}</a>`
  );

  const socialLinks = config.links.map(
    (l) => `<a href="${esc(l.url)}">${buildPicture(`link-${slugify(l.label)}`, "23%", `${l.label}: ${l.handle}`)}</a>`
  );

  const lines = [
    `<p align="center">${buildPicture("header", "100%", `${config.name} - ${config.role}`)}</p>`,
    `<p align="center">${buildPicture("about", "100%", `About ${config.name} as a git log graph`)}</p>`,
    `<p align="center">${buildPicture("stack", "100%", `Tech stack: ${config.stack.join(", ")}`)}</p>`,
    `<p align="center">${buildPicture("stats", "49%", `${config.username} GitHub statistics`)}\n${buildPicture("languages", "49%", `${config.username} top languages`)}</p>`,
    `<p align="center">${buildPicture("streak", "100%", `${config.username} contribution calendar and streak`)}</p>`,
    `<p align="center">${buildPicture("projects-heading", "100%", "Featured projects heading")}</p>`,
    `<p align="center">${projLinks[0]}\n${projLinks[1]}</p>`,
    `<p align="center">${projLinks[2]}\n${projLinks[3]}</p>`,
    `<p align="center">${socialLinks.join("\n")}</p>`,
    `<p align="center">${buildPicture("footer", "100%", "git push origin main - Everything up-to-date")}</p>`,
    "",
  ];
  return lines.join("\n\n");
}

async function main() {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  const data = await loadGithubData();
  const portraitCells = await loadPortraitGrid(config);
  const regularBuf = await readFile(resolve(__dirname, "fonts", "JetBrainsMono-Regular.ttf"));
  const boldBuf = await readFile(resolve(__dirname, "fonts", "JetBrainsMono-Bold.ttf"));
  const fontPack = new FontPack(regularBuf, boldBuf);

  await mkdir(cardsDir, { recursive: true });

  const outputs = [];
  for (const mode of ["light", "dark"]) {
    const theme = config.colors[mode];
    const cards = [
      ["header", await renderHeaderCard(config, theme, mode, portraitCells, fontPack)],
      ["about", await renderAboutCard(config, theme, fontPack)],
      ["stack", await renderStackCard(config, theme, fontPack)],
      ["stats", await renderStatsCard(data, theme, fontPack)],
      ["languages", await renderLanguagesCard(data, theme, mode, fontPack)],
      ["streak", await renderStreakCard(data, theme, mode, fontPack)],
      ["projects-heading", await renderProjectsHeadingCard(config, theme, fontPack)],
      ["footer", await renderFooterCard(theme, fontPack)],
    ];

    for (let i = 0; i < config.projects.length; i++) {
      const p = config.projects[i];
      cards.push([`project-${slugify(p.name)}`, await renderProjectCard(p, i, theme, fontPack)]);
    }
    for (let i = 0; i < config.links.length; i++) {
      const l = config.links[i];
      cards.push([`link-${slugify(l.label)}`, await renderLinkCard(l, i, theme, fontPack)]);
    }

    for (const [name, svgContent] of cards) {
      const file = resolve(cardsDir, `${name}-${mode}.svg`);
      await writeFile(file, svgContent + "\n", "utf8");
      outputs.push(`${name}-${mode}.svg`);
    }
  }

  await writeFile(resolve(rootDir, "README.md"), generateReadme(config), "utf8");
  console.log(`Rendered ${outputs.length} SVG cards into profile/cards/ and updated README.md (${data.isSample ? "sample data" : "fetched GitHub data"}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
