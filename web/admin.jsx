import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  Users,
  Boxes,
  History,
  CheckCircle2,
  Upload,
  Download,
  Inbox,
  RefreshCw,
} from "lucide-react";
import { downloadPacket, packet } from "./reviews";
import { useBrowserState } from "./Operations";
import "./style.css";
import "./v4.css";
const offline = import.meta.env.MODE === "standalone";
const seeds = [
  {
    id: "example-doc",
    type: "doctor",
    name: "周医生",
    summary: "山甲教学医院 · 妇产科 · 主治医师 · 科研教学",
    status: "待审核",
    revision: 1,
  },
  {
    id: "example-tool",
    type: "tool",
    name: "科室晨会计时器",
    summary: "徐医生 · 急诊科 · 科研教学 · HTML · v1 · 用于晨会发言倒计时",
    status: "待审核",
    revision: 1,
  },
];
function Admin() {
  const [records, save, temporary] = useBrowserState(
    "ph-offline-queue-v4",
    seeds,
  );
  const [remote, load] = useState([]),
    [token, auth] = useState(""),
    [tab, change] = useState("doctor"),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const items = offline ? records : remote;
  const pending = (type) =>
    items.filter((r) => r.type === type && r.status === "待审核");
  const done = items.filter((r) => r.status !== "待审核");
  const rows = tab === "history" ? done : pending(tab);
  const sections = [
    ["doctor", "医生审核", Users],
    ["tool", "工具审核", Boxes],
    ["history", "审核记录", History],
  ];
  async function server(key, data = {}) {
    wait(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Pangolin": "1",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      auth(key);
      load(result.items);
      say(data.status ? "已处理 · " + data.status : "已同步审核队列");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  async function upload(file) {
    if (!file) return;
    try {
      const requests = await packet(file, "review-requests");
      const next = records.slice();
      for (const r of requests) {
        const index = next.findIndex((x) => x.id === r.id && x.type === r.type);
        if (index === -1) next.unshift(r);
        else if (next[index].revision < r.revision) next[index] = r;
      }
      save(next);
      change(requests[0].type);
      say("已读取申请。同一版本只审核一次，可在审核记录导出结果。");
    } catch (e) {
      say(e.message);
    }
  }
  function decide(r, status, reason) {
    if (!offline)
      return server(token, {
        id: r.id,
        type: r.type,
        revision: r.revision,
        status,
        reason,
      });
    save(records.map((row) => (row === r ? { ...row, status, reason } : row)));
    say(r.name + " · " + status + "。可导出结果并回到医生端导入。");
  }
  return (
    <div className="opsPage">
      <header>
        <div className="container head row">
          <img src={import.meta.env.LOGO_SRC || "/logo.svg"} width="36" />
          <b>山甲医院</b>
          <span>审核运营台</span>
          <small>{offline ? "离线管理端" : "管理端"}</small>
          {token && (
            <button
              onClick={() => {
                auth("");
                load([]);
                say("");
              }}
            >
              退出
            </button>
          )}
        </div>
      </header>
      {!offline && !token ? (
        <form
          className="panel opsLogin"
          onSubmit={(e) => {
            e.preventDefault();
            server(e.target.elements.key.value);
          }}
        >
          <ShieldCheck color="#2564f4" />
          <h2>管理员登录</h2>
          <p>使用此实例的管理员密钥查看审核队列。</p>
          <input
            aria-label="管理员密钥"
            type="password"
            name="key"
            required
            autoComplete="off"
          />
          <button className="primary" disabled={busy}>
            进入管理端
          </button>
          <small>{msg}</small>
        </form>
      ) : (
        <main className="container">
          <div className="opsIntro">
            <div>
              <h1>审核中心</h1>
              <p>
                {offline
                  ? "离线模拟 · 默认展示两份虚构申请。导入医生端申请后可处理本机投稿。"
                  : "处理医生资料和工具投稿。请独立核实身份、内容与运行安全。"}
              </p>
            </div>
            <div className="row">
              {offline ? (
                <>
                  <label className="importFile">
                    <Upload size={17} />
                    导入申请
                    <input
                      type="file"
                      hidden
                      accept=".json"
                      onChange={(e) => {
                        upload(e.target.files[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    disabled={!done.length}
                    className="primary"
                    onClick={() =>
                      downloadPacket(
                        "review-results",
                        done.map(({ id, type, revision, status, reason }) => ({
                          id,
                          type,
                          revision,
                          status,
                          reason,
                        })),
                      )
                    }
                  >
                    <Download size={16} />
                    导出结果
                  </button>
                </>
              ) : (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => server(token)}
                >
                  <RefreshCw size={16} />
                  同步队列
                </button>
              )}
            </div>
          </div>
          <div className="opsStats">
            {sections.map(([key, label, Icon]) => (
              <button
                className="panel"
                key={key}
                onClick={() => change(key)}
                aria-pressed={tab === key}
              >
                <Icon size={24} />
                <span>
                  {key === "history" ? "已处理" : label + " · 待处理"}
                </span>
                <b>{key === "history" ? done.length : pending(key).length}</b>
              </button>
            ))}
          </div>
          {msg && (
            <div className="demoTip" role="status">
              {msg}
            </div>
          )}
          {temporary && offline && (
            <p>本次处置仅在页面打开时保留，请及时导出。</p>
          )}
          <section className="panel opsList">
            <h2>{sections.find((s) => s[0] === tab)[1]}</h2>
            {!rows.length && (
              <div className="external">
                <Inbox />
                当前没有{tab === "history" ? "审核记录" : "待处理申请"}
              </div>
            )}
            {rows.map((r) => (
              <article key={r.id + r.revision} className="reviewBox">
                <div className="workTitle">
                  <b>{r.name}</b>
                  <span className="tag">{r.status}</span>
                </div>
                <p>{r.summary}</p>
                {tab === "history" ? (
                  <small>审核意见 · {r.reason || "无补充说明"}</small>
                ) : (
                  <ReviewActions busy={busy} item={r} decide={decide} />
                )}
              </article>
            ))}
          </section>
          <p className="opsNote">
            原型仅演示资料审核，不核验真实执业资格。审核摘要不包含源文件，不能据此确认医疗质量和代码安全。
          </p>
        </main>
      )}
    </div>
  );
}
function ReviewActions({ busy, item, decide }) {
  const [note, edit] = useState("");
  return (
    <>
      <input
        aria-label="审核意见"
        placeholder="审核意见，退回修改时必填"
        maxLength={100}
        value={note}
        onChange={(e) => edit(e.target.value)}
      />
      <div className="reviewActions">
        <button
          disabled={busy || !note.trim()}
          onClick={() => decide(item, "已退回", note.trim())}
        >
          退回修改
        </button>
        <button
          className="primary"
          disabled={busy}
          onClick={() => decide(item, "已通过", note.trim())}
        >
          <CheckCircle2 size={16} />
          通过审核
        </button>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")).render(<Admin />);
