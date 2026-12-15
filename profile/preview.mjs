import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const port = Number(process.env.PORT || 4321);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

function renderReadmeHtml(readme, mode) {
  // Resolve <picture> blocks into the requested theme so both light and dark can be shown on one page.
  return readme
    .replace(/<picture>[\s\S]*?<\/picture>/g, (block) => {
      const srcMatch =
        mode === "dark"
          ? block.match(/prefers-color-scheme:\s*dark[\s\S]*?srcset="([^"]+)"/)
          : block.match(/prefers-color-scheme:\s*light[\s\S]*?srcset="([^"]+)"/);
      const imgMatch = block.match(/<img\s+([^>]+)>/);
      if (!srcMatch || !imgMatch) return block;
      const attrs = imgMatch[1].replace(/src="[^"]+"/, `src="${srcMatch[1]}"`);
      return `<img ${attrs}>`;
    })
    .replace(/\.\//g, "/");
}

function buildHtml(readme) {
  const lightHtml = renderReadmeHtml(readme, "light");
  const darkHtml = renderReadmeHtml(readme, "dark");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>fahm-codes README Preview (Light &amp; Dark)</title>
  <style>
    *{box-sizing:border-box;}
    body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;background:#161b22;color:#e6edf3;}
    header{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:12px 24px;background:#0d1117;border-bottom:1px solid #30363d;}
    .btns{display:flex;gap:8px;}
    button{background:#21262d;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:13px;}
    button.active{background:#059669;border-color:#10b981;color:#fff;}
    main{padding:28px 20px 60px;display:flex;flex-direction:column;align-items:center;gap:36px;}
    .panel{width:100%;max-width:1012px;border-radius:8px;overflow:hidden;border:1px solid #30363d;}
    .panel-bar{padding:10px 18px;font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;display:flex;justify-content:space-between;}
    .light-panel{background:#ffffff;color:#1f2328;border-color:#d1d9e0;}
    .light-panel .panel-bar{background:#f6f8fa;border-bottom:1px solid #d1d9e0;color:#59636e;}
    .dark-panel{background:#0d1117;color:#e6edf3;border-color:#30363d;}
    .dark-panel .panel-bar{background:#161b22;border-bottom:1px solid #30363d;color:#8b949e;}
    .markdown-body{padding:32px;width:100%;}
    .markdown-body p{margin:0 0 12px 0;text-align:center;display:flex;flex-wrap:wrap;justify-content:center;gap:12px;}
    .markdown-body p a{display:contents;}
    .markdown-body img{display:block;height:auto;}
    .hidden{display:none;}
  </style>
</head>
<body>
  <header>
    <strong>fahm-codes / README.md preview (GitHub width: 1012px)</strong>
    <div class="btns">
      <button class="active" onclick="setMode('both', this)">Both</button>
      <button onclick="setMode('light', this)">Light</button>
      <button onclick="setMode('dark', this)">Dark</button>
    </div>
  </header>
  <main>
    <section id="light" class="panel light-panel">
      <div class="panel-bar"><span>Light Mode (prefers-color-scheme: light)</span><span>1012px</span></div>
      <div class="markdown-body">${lightHtml}</div>
    </section>
    <section id="dark" class="panel dark-panel">
      <div class="panel-bar"><span>Dark Mode (prefers-color-scheme: dark)</span><span>1012px</span></div>
      <div class="markdown-body">${darkHtml}</div>
    </section>
  </main>
  <script>
    function setMode(mode, btn) {
      document.querySelectorAll('.btns button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('light').classList.toggle('hidden', mode === 'dark');
      document.getElementById('dark').classList.toggle('hidden', mode === 'light');
    }
  </script>
</body>
</html>`;
}

const server = createServer(async (req, res) => {
  try {
    const urlPath = (req.url || "/").split("?")[0];
    if (urlPath === "/" || urlPath === "/index.html") {
      const readme = await readFile(resolve(rootDir, "README.md"), "utf8");
      res.writeHead(200, { "Content-Type": MIME[".html"] });
      res.end(buildHtml(readme));
      return;
    }
    const safeRel = urlPath.replace(/^\/+/, "");
    const target = resolve(rootDir, safeRel);
    if (!target.startsWith(rootDir)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const data = await readFile(target);
    res.writeHead(200, { "Content-Type": MIME[extname(target)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Preview server running at http://127.0.0.1:${port}/`);
});
