import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, extname } from "node:path";
import { catalog } from "./catalog.mjs";

const production = process.argv.includes("--production");
const port = Number(process.env.PORT || 5173);
const dev = production
  ? null
  : await (
      await import("vite")
    ).createServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
mkdirSync(".data", { recursive: true });
const db = new DatabaseSync(process.env.DB_PATH || ".data/hospital.db");
db.exec(`CREATE TABLE IF NOT EXISTS doctors(id TEXT PRIMARY KEY, owner TEXT UNIQUE, meta TEXT);
CREATE TABLE IF NOT EXISTS tools(id TEXT PRIMARY KEY, owner TEXT, meta TEXT, body TEXT);
CREATE TABLE IF NOT EXISTS reactions(tool TEXT, user TEXT, action TEXT, PRIMARY KEY(tool,user,action));
CREATE TABLE IF NOT EXISTS visits(tool TEXT,user TEXT,time INTEGER);
CREATE TABLE IF NOT EXISTS feedback(tool TEXT,user TEXT,message TEXT,time INTEGER);`);
const query = (sql, ...args) => db.prepare(sql).all(...args);
const run = (sql, ...args) => db.prepare(sql).run(...args);
function check(ok, msg = "请求内容不正确", code = 400) {
  if (!ok) throw Object.assign(new Error(msg), { code });
}
function field(value, max) {
  check(
    typeof value === "string" && value.trim() && value.trim().length <= max,
  );
  return value.trim();
}
const server = createServer(async (req, res) => {
  let path;
  try {
    path = new URL(req.url, "http://localhost").pathname;
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (!path.startsWith("/api/")) {
    if (dev) return dev.middlewares(req, res);
    const file = resolve("dist", "." + (path === "/" ? "/index.html" : path));
    const mime = {
      ".js": "text/javascript",
      ".css": "text/css",
      ".svg": "image/svg+xml",
      ".html": "text/html",
    }[extname(file)];
    if (!file.startsWith(resolve("dist") + "/") || !mime || !existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Type", mime + "; charset=utf-8");
    return res.end(readFileSync(file));
  }
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const send = (obj) => res.end(JSON.stringify(obj));
  try {
    let user = req.headers.cookie?.match(
      /(?:^|; *)phid=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    if (!user) {
      user = randomUUID();
      res.setHeader(
        "Set-Cookie",
        `phid=${user}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000`,
      );
    }
    if (req.method === "GET" && path === "/api/tools") {
      const custom = query(
        "SELECT id,meta,owner=? AS mine FROM tools WHERE owner=? OR json_extract(meta,'$.status')='已通过' ORDER BY rowid DESC",
        user,
        user,
      ).map((r) => {
        const meta = JSON.parse(r.meta);
        if (!r.mine) delete meta.reason;
        return { ...meta, id: r.id, mine: !!r.mine };
      });
      const stats = query(
        "SELECT tool,count(*) AS total,sum(time>=?) AS week FROM visits GROUP BY tool",
        Date.now() - 7 * 86400000,
      );
      const flags = query(
        "SELECT tool,action,count(*) AS n,max(user=?) AS active FROM reactions GROUP BY tool,action",
        user,
      );
      const comments = query(
        "SELECT tool,count(*) AS total FROM feedback GROUP BY tool",
      );
      return send(
        [...custom, ...catalog].map((t) => {
          const v = stats.find((r) => r.tool === t.id);
          const flag = (a) =>
            flags.find((r) => r.tool === t.id && r.action === a);
          return {
            ...t,
            views: (t.views || 0) + (v?.total || 0),
            week: (t.week || 0) + (v?.week || 0),
            stars: (t.stars || 0) + (flag("star")?.n || 0),
            saved: !!flag("star")?.active,
            interested: !!flag("interest")?.active,
            leads: t.mine ? flag("interest")?.n || 0 : undefined,
            comments: comments.find((r) => r.tool === t.id)?.total || 0,
          };
        }),
      );
    }
    check(
      req.method === "POST" &&
        req.headers["content-type"] === "application/json" &&
        req.headers["x-pangolin"] === "1",
    );
    check(
      Number(req.headers["content-length"]) <= 1200000,
      "内容过大，请上传小于 1 MB 的工具",
    );
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const data = JSON.parse(Buffer.concat(chunks).toString());
    check(data && typeof data === "object");
    if (path === "/api/profile") {
      const prev = query("SELECT id,meta FROM doctors WHERE owner=?", user)[0];
      if (!data.profile)
        return send(prev ? { id: prev.id, ...JSON.parse(prev.meta) } : null);
      const { name, hospital, dept, title, focus } = data.profile;
      const id = prev?.id || randomUUID();
      const meta = {
        name: field(name, 12),
        hospital: field(hospital, 32),
        dept: field(dept, 12),
        title: field(title, 12),
        focus: field(focus, 12),
        status: "待审核",
        revision: Math.max(
          Date.now(),
          prev ? JSON.parse(prev.meta).revision + 1 : 0,
        ),
      };
      run(
        "INSERT INTO doctors VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET meta=excluded.meta",
        id,
        user,
        JSON.stringify(meta),
      );
      return send({ id, ...meta });
    }
    if (path === "/api/admin") {
      const secret = process.env.PANGOLIN_ADMIN_TOKEN;
      check(
        secret && req.headers.authorization === "Bearer " + secret,
        "管理员密钥未配置或不正确",
        403,
      );
      if (data.status) {
        check(
          ["tool", "doctor"].includes(data.type) &&
            ["已通过", "已退回"].includes(data.status),
        );
        const table = data.type === "doctor" ? "doctors" : "tools";
        const row = query(
          "SELECT meta FROM " + table + " WHERE id=?",
          field(data.id, 50),
        )[0];
        check(row, "记录不存在", 404);
        const meta = JSON.parse(row.meta);
        check(
          (meta.revision ?? meta.created) === data.revision &&
            (!meta.status || meta.status === "待审核"),
          "申请已变更，请同步队列后再处理",
          409,
        );
        const reason = data.reason ? field(data.reason, 100) : "";
        check(data.status !== "已退回" || reason, "退回需填写意见");
        run(
          "UPDATE " + table + " SET meta=? WHERE id=?",
          JSON.stringify({ ...meta, status: data.status, reason }),
          data.id,
        );
      }
      const items = ["doctors", "tools"].flatMap((table) =>
        query("SELECT id,meta FROM " + table).map(({ id, meta }) => {
          const m = JSON.parse(meta),
            doctor = table === "doctors";
          return {
            id,
            type: doctor ? "doctor" : "tool",
            name: m.name,
            revision: m.revision ?? m.created,
            status: m.status || "待审核",
            reason: m.reason,
            summary: (doctor
              ? [m.hospital, m.dept, m.title, m.focus]
              : [
                  m.author,
                  m.dept,
                  m.kind,
                  m.mode,
                  "v" + (m.version || 1),
                  m.desc,
                ]
            ).join(" · "),
          };
        }),
      );
      return send({ items: items.sort((a, b) => b.revision - a.revision) });
    }
    if (path === "/api/publish") {
      const { mode, icon } = data;
      check(
        ["html", "zip", "link"].includes(mode) &&
          Number.isInteger(icon) &&
          icon >= 0 &&
          icon <= 11,
      );
      const body = field(data.body, 1000000);
      if (mode === "link") {
        check(/^https:\/\//i.test(body), "仅支持 HTTPS 地址");
        const u = new URL(body);
        check(!u.username && !u.password);
      }
      const meta = {
        name: field(data.name, 24),
        desc: field(data.desc, 120),
        author: field(data.author, 12),
        dept: field(data.dept, 12),
        kind: field(data.kind, 12),
        title: "社区创作者",
        status: "待审核",
        mode,
        icon,
        paid: !!data.paid,
        created: Date.now(),
      };
      if (data.updateId) {
        const existing = query(
          "SELECT owner,meta FROM tools WHERE id=?",
          field(data.updateId, 40),
        )[0];
        check(existing?.owner === user, "仅作者可更新工具", 403);
        const prev = JSON.parse(existing.meta);
        check(prev.created === data.previous, "已有新版本，请刷新后再试", 409);
        meta.created = Math.max(meta.created, prev.created + 1);
        meta.version = (prev.version || 1) + 1;
        meta.changes = [
          {
            time: meta.created,
            version: meta.version,
            note: field(data.note, 100),
          },
          ...(prev.changes || []),
        ];
        run(
          "UPDATE tools SET meta=?,body=? WHERE id=?",
          JSON.stringify(meta),
          body,
          data.updateId,
        );
        return send({ id: data.updateId });
      }
      const id = randomUUID();
      run(
        "INSERT INTO tools VALUES(?,?,?,?)",
        id,
        user,
        JSON.stringify(meta),
        body,
      );
      return send({ id });
    }
    const id = field(data.id, 40);
    const tool = query("SELECT * FROM tools WHERE id=?", id)[0];
    check(tool || catalog.some((t) => t.id === id), "该工具已下架", 404);
    if (tool && tool.owner !== user)
      check(JSON.parse(tool.meta).status === "已通过", "此版本尚未公开", 403);
    switch (path) {
      case "/api/detail":
        return send({
          body: tool?.body,
          feedback: query(
            "SELECT message,time,user=? AS mine FROM feedback WHERE tool=? ORDER BY rowid DESC LIMIT 100",
            user,
            id,
          ),
        });
      case "/api/visit":
        run("INSERT INTO visits VALUES(?,?,?)", id, user, Date.now());
        break;
      case "/api/react":
        check(
          ["star", "interest"].includes(data.action) &&
            typeof data.active === "boolean",
        );
        run(
          data.active
            ? "INSERT OR IGNORE INTO reactions VALUES(?,?,?)"
            : "DELETE FROM reactions WHERE tool=? AND user=? AND action=?",
          id,
          user,
          data.action,
        );
        break;
      case "/api/feedback":
        run(
          "INSERT INTO feedback VALUES(?,?,?,?)",
          id,
          user,
          field(data.message, 300),
          Date.now(),
        );
        break;
      case "/api/remove":
        check(tool?.owner === user, "仅发布者可下架", 403);
        for (const table of ["feedback", "visits", "reactions"])
          run("DELETE FROM " + table + " WHERE tool=?", id);
        run("DELETE FROM tools WHERE id=?", id);
        break;
      default:
        check(false, "未知操作", 404);
    }
    send({ ok: true });
  } catch (e) {
    res.statusCode = typeof e.code === "number" ? e.code : 400;
    send({
      error:
        typeof e.code === "number" ? e.message : "请检查提交内容或地址格式",
    });
  }
});
server.listen(port, "0.0.0.0", () =>
  console.log("山甲医院 running on " + server.address().port),
);
