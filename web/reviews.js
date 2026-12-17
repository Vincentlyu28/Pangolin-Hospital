export function requestsFor(profile, tools) {
  const items = tools
    .filter((t) => t.mine && t.status === "待审核")
    .map((t) => ({
      id: t.id,
      type: "tool",
      name: t.name,
      revision: t.created,
      status: t.status,
      summary: [
        t.author,
        t.dept,
        t.kind,
        t.mode.toUpperCase(),
        "v" + t.version,
        t.desc,
      ].join(" · "),
    }));
  if (profile?.status === "待审核")
    items.unshift({
      id: profile.id,
      type: "doctor",
      revision: profile.revision,
      status: profile.status,
      name: profile.name,
      summary: [
        profile.hospital,
        profile.dept,
        profile.title,
        profile.focus,
      ].join(" · "),
    });
  return items;
}
export function downloadPacket(type, items) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ type, items })], { type: "application/json" }),
  );
  link.download = type + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
export async function packet(file, type) {
  if (!file || file.size > 2000000) throw Error("请选择 2 MB 以内的审核文件");
  let payload;
  try {
    payload = JSON.parse(await file.text());
  } catch {
    throw Error("请使用从另一端导出的 JSON 文件");
  }
  const valid = (r) =>
    r &&
    typeof r.id === "string" &&
    Number.isSafeInteger(r.revision) &&
    ["doctor", "tool"].includes(r.type) &&
    (type === "review-requests"
      ? r.status === "待审核" &&
        typeof r.name === "string" &&
        typeof r.summary === "string"
      : ["已退回", "已通过"].includes(r.status) &&
        typeof r.reason === "string" &&
        (r.status !== "已退回" || r.reason.trim()));
  if (
    payload?.type !== type ||
    !Array.isArray(payload.items) ||
    !payload.items.length ||
    !payload.items.every(valid)
  )
    throw Error("文件类型或格式不匹配，请检查后重试");
  return payload.items;
}
