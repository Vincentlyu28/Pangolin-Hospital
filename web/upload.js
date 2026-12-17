import { unzipSync, strFromU8 } from "fflate";
export async function readTool(file, mode) {
  if (file.size > 1000000) throw Error("请使用小于 1 MB 的文件");
  if (mode === "html") {
    if (!/\.html?$/i.test(file.name)) throw Error("请选择 HTML 文件");
    return file.text();
  }
  let total = 0;
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(f) {
      if ((total += f.originalSize) > 1000000)
        throw Error("解压后总大小不能超过 1 MB");
      return !f.name.startsWith("__MACOSX/") && !f.name.endsWith("/");
    },
  });
  const indexes = Object.keys(files).filter((p) =>
    /(^|\/)index\.html$/i.test(p),
  );
  if (indexes.length !== 1) throw Error("ZIP 中需要有且仅有一个 index.html");
  const entry = indexes[0],
    html = strFromU8(files[entry]);
  if (Object.keys(files).length === 1) return html;
  // Template contents remain inert. Only the sandbox receives the assembled document.
  const template = document.createElement("template");
  template.innerHTML = html;
  const base = new URL("https://bundle.invalid/" + entry);
  let budget = 1000000;
  for (const el of template.content.querySelectorAll(
    'script[src],link[rel="stylesheet"][href],img[src]',
  )) {
    const attr = el.tagName === "LINK" ? "href" : "src";
    const raw = el.getAttribute(attr);
    if (raw.startsWith("data:")) continue;
    const url = new URL(raw, base);
    const key = decodeURIComponent(url.pathname.slice(1));
    const bytes = files[key];
    if (url.origin !== base.origin || !(bytes instanceof Uint8Array))
      throw Error("资源缺失或非本地文件：" + raw);
    const mime =
      el.tagName === "SCRIPT"
        ? "text/javascript"
        : el.tagName === "LINK"
          ? "text/css"
          : {
              png: "image/png",
              jpg: "image/jpeg",
              jpeg: "image/jpeg",
              webp: "image/webp",
              gif: "image/gif",
            }[key.split(".").pop().toLowerCase()];
    if (!mime) throw Error("不支持的图片类型：" + key);
    if ((budget -= (bytes.length * 4) / 3) < 0)
      throw Error("合并后文件超过 1 MB");
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    el.setAttribute(attr, "data:" + mime + ";base64," + btoa(binary));
  }
  if (new Blob([template.innerHTML]).size > 1000000)
    throw Error("合并后文件超过 1 MB");
  return template.innerHTML;
}
export const sandboxHead = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; worker-src 'none'"><meta name="referrer" content="no-referrer">`;
