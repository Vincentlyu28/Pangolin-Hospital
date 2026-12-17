import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const asset = async (filename, mime) =>
  "data:" +
  mime +
  ";base64," +
  (await readFile("web/public/" + filename)).toString("base64");
const logo = await asset("logo.svg", "image/svg+xml");
const hero = await asset("hero.svg", "image/svg+xml");
const example = await readFile("web/public/example.html", "utf8");
for (const [entry, filename, title] of [
  ["main", "Pangolin-Hospital", "医生工具广场"],
  ["admin", "Pangolin-Admin", "审核运营台"],
]) {
  const result = await build({
    configFile: false,
    root: "web",
    mode: "standalone",
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      "import.meta.env.EXAMPLE_HTML": JSON.stringify(example),
      "import.meta.env.LOGO_SRC": JSON.stringify(logo),
      "import.meta.env.HERO_SRC": JSON.stringify(hero),
    },
    build: {
      write: false,
      minify: "esbuild",
      target: "es2020",
      lib: {
        name: "Pangolin",
        entry: resolve("web/" + entry + ".jsx"),
        formats: ["iife"],
      },
    },
  });
  const output = [result].flat().flatMap((r) => r.output);
  const code = output.find((item) => item.type === "chunk").code;
  const css = output.find((item) => item.fileName.endsWith(".css")).source;
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>山甲医院 · ${title} · 离线体验</title>
<link rel="icon" href="${logo}"><style>${css}</style></head>
<body><div id="root"><p style="padding:24px">请将本文件下载至本地，并用 Chrome、Edge 或 Safari 浏览器打开以体验交互。</p></div>
<script>${code.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
  await mkdir("demo", { recursive: true });
  await writeFile("demo/" + filename + ".html", html);
  console.log("demo/" + filename + ".html", Buffer.byteLength(html), "bytes");
}
