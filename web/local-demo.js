// One local browser identity. No account, patient data or network service is required.
import { catalog } from "../catalog.mjs";

const storeKey = "pangolin-hospital-demo-v1";
let memory = { tools: [], interactions: {} };
let storage;
try {
  const saved = window.localStorage.getItem(storeKey);
  if (saved) memory = JSON.parse(saved);
  storage = window.localStorage;
} catch {
  // Storage can be disabled for file: and sandboxed previews.
}
function commit(next) {
  if (storage) {
    try {
      storage.setItem(storeKey, JSON.stringify(next));
    } catch (e) {
      if (e.name === "QuotaExceededError")
        throw Error("本地存储空间不足，请下架不用的示例工具后再试。");
      storage = undefined;
    }
  }
  memory = next;
}
export async function demoApi(path, data = {}) {
  const { tools, interactions } = memory;
  const { id } = data;
  if (path === "tools") {
    return [...tools, ...catalog].map(({ body, ...t }) => {
      const item = interactions[t.id] || {};
      const visits = item.visits || [];
      return {
        ...t,
        saved: !!item.star,
        interested: !!item.interest,
        leads: Number(!!item.interest),
        comments: item.feedback?.length || 0,
        views: (t.views || 0) + visits.length,
        week:
          (t.week || 0) +
          visits.filter((time) => Date.now() - time < 604800000).length,
        stars: (t.stars || 0) + Number(!!item.star),
      };
    });
  }
  if (path === "publish") {
    const {
      name,
      author,
      desc,
      dept,
      kind,
      icon,
      mode,
      paid,
      updateId,
      body,
      note,
    } = data;
    if (![name, author, desc, body].every((v) => v.trim()))
      throw Error("请填写完整的工具信息");
    if (mode === "link") {
      const link = new URL(body);
      if (link.protocol !== "https:" || link.username || link.password)
        throw Error("请使用不含账号密码的 HTTPS 链接");
    }
    const prev = tools.find((t) => t.id === updateId);
    if (updateId && !prev) throw Error("仅能更新自己的本地工具");
    const key = prev?.id || "local-" + Date.now();
    const created = Date.now();
    const version = (prev?.version || 0) + 1;
    const changes = prev
      ? [{ version, time: created, note }, ...(prev.changes || [])]
      : undefined;
    const entry = {
      id: key,
      body,
      name,
      author,
      desc,
      dept,
      kind,
      icon,
      mode,
      paid,
      created,
      version,
      changes,
      mine: true,
      status: "待审核",
      title: "本地创作者",
    };
    commit({
      tools: [entry, ...tools.filter((t) => t.id !== key)],
      interactions,
    });
    return { id: key };
  }
  if (path === "review") {
    if (!tools.some((t) => t.id === id)) throw Error("未找到本地投稿");
    commit({
      tools: tools.map((t) =>
        t.id === id ? { ...t, status: data.status, reason: data.reason } : t,
      ),
      interactions,
    });
    return;
  }
  const item = { ...interactions[id] };
  if (path === "detail")
    return {
      body: tools.find((t) => t.id === id)?.body,
      feedback: item.feedback || [],
    };
  if (path === "remove") {
    const remaining = { ...interactions };
    delete remaining[id];
    commit({
      tools: tools.filter((t) => t.id !== id),
      interactions: remaining,
    });
    return;
  }
  if (path === "visit") item.visits = [...(item.visits || []), Date.now()];
  else if (path === "react") item[data.action] = data.active;
  else if (path === "feedback")
    item.feedback = [
      { message: data.message.trim(), time: Date.now(), mine: true },
      ...(item.feedback || []),
    ];
  else throw Error("演示版不支持此操作");
  commit({ tools, interactions: { ...interactions, [id]: item } });
}
