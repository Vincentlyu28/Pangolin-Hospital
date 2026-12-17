import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Plus,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Bookmark,
  Flame,
  Play,
  HeartPulse,
  Baby,
  Scale,
  CalendarHeart,
  Droplets,
  Activity,
  Thermometer,
  GlassWater,
  X,
  ExternalLink,
  UploadCloud,
  FileCode2,
  FileArchive,
  Link2,
  Share2,
  Trash2,
  BookOpen,
  Info,
  LayoutGrid,
  Copy,
  Timer,
  ClipboardCheck,
  Gauge,
  ChartNoAxesCombined,
  CalendarRange,
  ListChecks,
  ShieldCheck,
  UserRoundPlus,
} from "lucide-react";
import { calcs } from "./calcs";
import { readTool, sandboxHead } from "./upload";
import Directory from "./Directory";
import ResearchShowcase from "./ResearchShowcase";
import Workflows from "./Workflows";
import { DoctorForm, DoctorHome, Welcome, useBrowserState } from "./Operations";
import Practice from "./Practice";
import { departments, kinds, allDept, allKind, matches } from "./directory";
import "./style.css";
import "./v4.css";

const colors = [
  "#ff596a",
  "#16bba9",
  "#9461ef",
  "#fb739f",
  "#ff9b32",
  "#3f86fb",
  "#5365e7",
  "#16abd6",
  "#73b649",
  "#fa7d43",
  "#3984de",
  "#14a6a2",
  "#3165ee",
  "#00a38c",
  "#1d96b3",
];
const standalone = import.meta.env.MODE === "standalone";
const exampleHTML = import.meta.env.EXAMPLE_HTML;
const fmt = (n) => n.toLocaleString("en-US");
async function api(path, data) {
  if (standalone) return (await import("./local-demo")).demoApi(path, data);
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Pangolin": "1" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const value = await res.json();
  if (!res.ok) throw Error(value.error);
  return value;
}
function Avatar({ i = 9, size = 26 }) {
  const hair = ["#293655", "#44343b", "#5e382a", "#352b3c"][i % 4],
    female = [1, 2, 3, 7].includes(i);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      style={{
        borderRadius: "50%",
        background: ["#cde7ff", "#ffe8cf", "#fcd9d7", "#dddffe", "#cdecea"][
          i % 5
        ],
      }}
    >
      {female && <path fill={hair} d="M8 39Q6 24 11 13Q24-4 37 13L41 40Z" />}
      <path fill="white" d="M3 50Q5 35 24 34Q43 35 45 50" />
      <path fill="#4885cd" d="M17 35L24 48 31 35" />
      <rect x="20" y="29" width="8" height="10" rx="4" fill="#f3ae82" />
      <rect x="11" y="7" width="26" height="28" rx="13" fill="#ffcfaa" />
      <path
        fill={hair}
        d={
          female
            ? "M10 25C3 1 26 1 30 7Q42 7 37 25L29 13Q24 20 12 20Z"
            : i % 2
              ? "M11 24Q7 19 10 12L7 8Q11 9 22 4Q41 1 37 24L32 15Q24 20 14 17Z"
              : "M11 24Q5 10 15 8Q17 2 28 5Q41 6 37 24L32 16Q23 18 17 14Z"
        }
      />
      <g fill={hair}>
        <circle cx="18" cy="23" r="1.4" />
        <circle cx="30" cy="23" r="1.4" />
      </g>
      <path
        d="M21 29q3 3 6 0"
        fill="none"
        stroke="#bc6950"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {i % 3 === 0 && (
        <g fill="none" stroke="#283650" strokeWidth="1.5">
          <circle cx="18" cy="23" r="5" />
          <circle cx="30" cy="23" r="5" />
          <path d="M23 23h2" />
        </g>
      )}
    </svg>
  );
}
function Kidney() {
  return (
    <svg viewBox="0 0 36 36" fill="white">
      <path id="kid" d="M15 15C20 3 7 3 4 12S3 30 10 29C18 29 12 21 15 15" />
      <path d="M21 15C16 3 29 3 32 12S33 30 26 29C18 29 24 21 21 15" />
      <path
        d="M11 16Q17 15 16 31M25 16Q19 15 20 31"
        fill="none"
        stroke="white"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Icon({ i, size = 50 }) {
  const Component = [
    HeartPulse,
    Kidney,
    Baby,
    CalendarHeart,
    Droplets,
    Scale,
    Activity,
    GlassWater,
    Thermometer,
    Gauge,
    Timer,
    ClipboardCheck,
    CalendarRange,
    ListChecks,
    ChartNoAxesCombined,
  ][i];
  return (
    <span
      className="icon"
      style={{
        "--color": colors[i],
        width: size,
        height: size,
        borderRadius: size * 0.27,
      }}
    >
      <Component />
    </span>
  );
}
function Select({ value, options, onChange }) {
  return (
    <label className="select">
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
function Calculator({ id }) {
  const { fields, formula, calc } = calcs[id],
    [values, set] = state(fields.map((f) => f[1]));
  const valid = fields.every(
    ([, v, min, max], i) =>
      values[i] !== "" &&
      (typeof min !== "number" || (+values[i] >= min && +values[i] <= max)),
  );
  return (
    <div className="calculator">
      <div className="fields">
        {fields.map(([label, v, min, max], i) => (
          <label key={label}>
            {label}
            {Array.isArray(min) ? (
              <Select
                options={min}
                value={values[i]}
                onChange={(x) => set(values.map((v, j) => (j === i ? x : v)))}
              />
            ) : (
              <input
                type={min === "date" ? "date" : "number"}
                min={min}
                max={max}
                value={values[i]}
                onChange={(e) =>
                  set(values.map((v, j) => (j === i ? e.target.value : v)))
                }
              />
            )}
          </label>
        ))}
      </div>
      <div className="result">
        <span>计算结果</span>
        <strong>
          {valid
            ? calc(
                ...values.map((x, i) =>
                  typeof fields[i][2] === "number" ? +x : x,
                ),
              )
            : "请输入有效范围内的数值"}
        </strong>
        <button onClick={() => set(fields.map((f) => f[1]))}>重置示例</button>
      </div>
      <small>{formula}</small>
    </div>
  );
}
function Frame({ body }) {
  return (
    <iframe
      title="沙箱体验"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      srcDoc={sandboxHead + body}
    />
  );
}
function Modal({ close, children, wide }) {
  effect(() => {
    const key = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className={"modal " + (wide ? "wide" : "")}
      >
        <button aria-label="关闭" className="close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </div>
  );
}
function Publish({ close, done, existing, dept, kind, profile }) {
  const [mode, change] = state(existing?.mode || "html"),
    [body, setBody] = state(""),
    [error, err] = state(""),
    [file, setFile] = state(""),
    [preview, show] = state(false),
    [busy, wait] = state(false);
  const [meta, set] = state({
    name: "",
    author: profile?.name || "",
    desc: "",
    dept: dept === allDept ? profile?.dept || "全科" : dept,
    kind: kind === allKind ? "医学计算" : kind,
    icon: 0,
    paid: false,
    ...existing,
    note: "",
  });
  const prop = (k) => ({
    value: meta[k],
    onChange: (e) => set({ ...meta, [k]: e.target.value }),
    required: true,
  });
  async function load(f) {
    if (!f) return;
    setFile("");
    setBody("");
    err("");
    wait(true);
    try {
      const value = await readTool(f, mode);
      if (!value.trim()) throw Error("文件内容为空");
      setBody(value);
      setFile(f.name);
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (!body.trim()) return err("请先选择文件或填写链接");
    if (mode === "link" && !/^https:\/\//i.test(body))
      return err("请输入 HTTPS 地址");
    err("");
    if (!preview) return show(true);
    wait(true);
    try {
      const { id } = await api("publish", {
        ...meta,
        mode,
        body,
        updateId: existing?.id,
        previous: existing?.created,
      });
      await done(id);
    } catch (e) {
      err(e.message);
      wait(false);
    }
  }
  return (
    <Modal close={close}>
      <h2>{preview ? "预览与确认" : existing ? "发布新版本" : "发布工具"}</h2>
      <p className="muted">
        仅用于原型演示，请勿上传患者信息、密钥或未经授权的内容。
      </p>
      {standalone && (
        <div className="demoTip">
          <span>投稿先到工作台，模拟审核通过后展示</span>
          {!preview && !existing && !body && !busy && (
            <button
              onClick={() => {
                change("html");
                setFile("example.html");
                setBody(exampleHTML);
                set({
                  ...meta,
                  name: "科室晨会计时器",
                  desc: "每人发言一分钟，支持暂停、继续与重新计时。",
                  author: profile?.name || "山甲医生",
                  icon: 10,
                  kind: "科研教学",
                  paid: true,
                });
                err("");
              }}
            >
              填入示例 <ArrowRight />
            </button>
          )}
        </div>
      )}
      <form onSubmit={submit}>
        {!preview ? (
          <>
            <div className="modes">
              {[
                ["html", "HTML 文件", FileCode2],
                ["zip", "ZIP 压缩包", FileArchive],
                ["link", "外部链接", Link2],
              ].map(([m, label, C]) => (
                <button
                  disabled={busy}
                  key={m}
                  type="button"
                  className={mode === m ? "active" : ""}
                  onClick={() => {
                    change(m);
                    setBody("");
                    setFile("");
                    err("");
                  }}
                >
                  <C />
                  {label}
                </button>
              ))}
            </div>
            {mode === "link" ? (
              <input
                required
                type="url"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="https:// 仅展示并跳转至原网站"
              />
            ) : (
              <label
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  load(e.dataTransfer.files[0]);
                }}
              >
                <input
                  hidden
                  type="file"
                  accept={mode === "zip" ? ".zip" : ".html,.htm"}
                  onChange={(e) => load(e.target.files[0])}
                />
                <UploadCloud />
                {file || "点击上传或拖入文件"}
                <small>
                  {mode === "zip"
                    ? "index.html 和本地 CSS、普通 JS、图片"
                    : "独立 HTML · 样式和脚本须内联"}{" "}
                  · 最大 1 MB
                </small>
              </label>
            )}
            <div className="fields">
              <label>
                工具名称
                <input
                  placeholder="例如：随访日期计算器"
                  maxLength={24}
                  {...prop("name")}
                />
              </label>
              <label>
                作者署名
                <input
                  placeholder="你的公开昵称"
                  maxLength={12}
                  {...prop("author")}
                />
              </label>
              <label>
                临床专科
                <Select
                  value={meta.dept}
                  options={departments}
                  onChange={(dept) => set({ ...meta, dept })}
                />
              </label>
              <label>
                工具类别
                <Select
                  value={meta.kind}
                  options={kinds}
                  onChange={(kind) => set({ ...meta, kind })}
                />
              </label>
            </div>
            <label>
              工具简介
              <textarea
                placeholder="适用场景、依据和使用限制"
                maxLength="120"
                {...prop("desc")}
              />
            </label>
            {existing && (
              <label>
                本次更新
                <input
                  {...prop("note")}
                  maxLength={100}
                  placeholder="请重新上传完整工具，并说明本次改动"
                />
              </label>
            )}
            <div className="row choices">
              工具图标
              {colors.slice(0, 12).map((c, i) => (
                <button
                  type="button"
                  aria-label={"图标" + (i + 1)}
                  key={i}
                  className={meta.icon === i ? "chosen" : ""}
                  onClick={() => set({ ...meta, icon: i })}
                >
                  <Icon i={i} size={31} />
                </button>
              ))}
            </div>
            <label className="row">
              <input
                type="checkbox"
                checked={meta.paid}
                onChange={(e) => set({ ...meta, paid: e.target.checked })}
              />
              收集付费订阅意向（不收款）
            </label>
          </>
        ) : (
          <>
            <div className="row">
              <Icon i={meta.icon} />
              <b>{meta.name}</b>
              {meta.dept} · {meta.author}
            </div>
            <p>{meta.desc}</p>
            {mode === "link" ? (
              <p className="notice">{body}</p>
            ) : (
              <Frame body={body} />
            )}
            <label className="row">
              <input type="checkbox" required />
              我有权公开此工具，已检查内容且不含敏感信息。
            </label>
          </>
        )}
        {error && <p className="error">{error}</p>}
        <div className="actions">
          {preview && (
            <button type="button" onClick={() => show(false)}>
              返回编辑
            </button>
          )}
          <button disabled={busy} className="primary">
            {preview ? "提交审核" : "预览工具"}
            <ArrowRight />
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Detail({
  t,
  close,
  react,
  refresh,
  notify,
  remove,
  edit,
  progress,
  onTask,
}) {
  const [detail, set] = state(null),
    [msg, type] = state(""),
    [run, start] = state(false),
    [confirm, ask] = state(false);
  const fetchDetail = () =>
    api("detail", { id: t.id })
      .then(set)
      .catch((e) => notify(e.message));
  effect(() => {
    fetchDetail();
    if (t.mode === "builtin") visit();
  }, [t.id]);
  const visit = () =>
    api("visit", { id: t.id })
      .then(refresh)
      .catch((e) => notify(e.message));
  async function send(e) {
    e.preventDefault();
    if (!msg.trim()) return;
    try {
      await api("feedback", { id: t.id, message: msg });
      type("");
      fetchDetail();
      refresh();
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <Modal close={close} wide>
      <div className="row detailHead">
        <Icon i={t.icon} />
        <div>
          <h2>{t.name}</h2>
          <small>
            {t.dept} · {t.kind} · {t.author} · {t.title}
          </small>
        </div>
      </div>
      <p>{t.desc}</p>
      {t.status && (
        <div className="demoTip">
          工具审核 · {t.status} {t.reason && " · " + t.reason}
        </div>
      )}
      {!t.url && t.mode !== "builtin" && (
        <div className="versions">
          v{t.version || 1} · {new Date(t.created).toLocaleDateString("zh-CN")}
          {t.changes && (
            <details>
              <summary>更新记录</summary>
              {t.changes.map((c) => (
                <p key={c.version}>
                  v{c.version} · {new Date(c.time).toLocaleDateString("zh-CN")}{" "}
                  · {c.note}
                </p>
              ))}
            </details>
          )}
        </div>
      )}
      {!t.url && (
        <>
          <div className="notice">
            <Info />
            仅供演示与交流，未经临床验证。请使用虚构数据，不可用于诊疗。
          </div>
        </>
      )}
      {t.mode === "builtin" ? (
        ["roster", "follow"].includes(t.id) ? (
          <Workflows id={t.id} value={progress[t.id]} change={onTask} />
        ) : calcs[t.id] ? (
          <Calculator id={t.id} />
        ) : (
          <Practice id={t.id} />
        )
      ) : t.url ? (
        <ResearchShowcase tool={t} visit={visit} />
      ) : !detail ? (
        <p>加载中…</p>
      ) : t.mode === "link" ? (
        <div className="external">
          <p>即将前往第三方网站，请自行核实来源</p>
          <b>{new URL(detail.body).hostname}</b>
          <a
            className="primary"
            href={detail.body}
            target="_blank"
            rel="noopener noreferrer"
            onClick={visit}
          >
            打开外部工具
            <ExternalLink />
          </a>
        </div>
      ) : run ? (
        <Frame body={detail.body} />
      ) : (
        <div className="external">
          此工具由社区上传，运行前请确认信任作者。
          <button
            className="primary"
            onClick={() => {
              start(true);
              visit();
            }}
          >
            <Play />
            在沙箱中运行
          </button>
        </div>
      )}
      <div className="bar row">
        <button onClick={() => react(t, "star")}>
          <Bookmark fill={t.saved ? "currentColor" : "none"} />
          {t.saved ? "已收藏" : "收藏"} {fmt(t.stars)}
        </button>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                standalone
                  ? t.name + " · " + t.dept + " · " + t.desc
                  : location.href,
              );
              notify(standalone ? "已复制工具介绍" : "分享链接已复制");
            } catch {
              window.prompt(
                standalone ? "复制工具介绍" : "复制工具链接",
                standalone
                  ? t.name + " · " + t.dept + " · " + t.desc
                  : location.href,
              );
            }
          }}
        >
          {standalone ? (
            <>
              <Copy />
              复制介绍
            </>
          ) : (
            <>
              <Share2 />
              分享
            </>
          )}
        </button>
        {t.paid && (
          <button onClick={() => react(t, "interest")}>
            {t.interested ? "已登记意向" : "有意付费订阅"}（不扣款）
          </button>
        )}
        {t.mine && <button onClick={edit}>发布新版本</button>}
        {t.mine && (
          <button
            className="error"
            onClick={() => (confirm ? remove(t) : ask(true))}
          >
            <Trash2 />
            {confirm ? "确认移除及清空反馈" : "下架"}
          </button>
        )}
      </div>
      <h3>同行反馈 ({t.comments})</h3>
      <form className="row comment" onSubmit={send}>
        <input
          maxLength={300}
          placeholder={
            standalone
              ? "写一条本地反馈，勿包含患者信息"
              : "提出改进建议，请勿包含患者信息"
          }
          value={msg}
          onChange={(e) => type(e.target.value)}
        />
        <button disabled={!msg.trim()} className="primary">
          发送
        </button>
      </form>
      {detail?.feedback.map((f, i) => (
        <div key={i} className="feedback">
          <small>
            {f.mine ? "我" : "社区用户"} ·{" "}
            {new Date(f.time).toLocaleString("zh-CN")}
          </small>
          <div>{f.message}</div>
        </div>
      ))}
    </Modal>
  );
}
const pages = ["工具广场", "排行榜", "我的工作台"];
function AIGuide({ notify }) {
  const prompt =
    "帮我制作一个用于【专科和场景】的单页工具，目标是【任务】。先询问缺失的依据、输入输出和边界条件，不自行编造医学公式或阈值。最终输出一个可离线运行的 index.html，所有 CSS、JavaScript 内联，小于 1 MB，兼容手机，禁止网络调用、外部依赖、保存或传输数据。只提供虚构示例，标明适用限制和来源，不输出诊疗建议。另列出正常、边界、错误输入的测试用例及预期结果，供我独立复核。";
  return (
    <div className="ai">
      <b>用 AI 辅助创作</b>
      <p>{prompt}</p>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(prompt);
            notify("已复制创作提示词");
          } catch {
            window.prompt("复制提示词", prompt);
          }
        }}
      >
        <Copy />
        复制提示词
      </button>
      <a
        href={
          standalone
            ? "data:text/html;charset=utf-8," + encodeURIComponent(exampleHTML)
            : "/example.html"
        }
        download="example.html"
      >
        下载 HTML 示例
      </a>
    </div>
  );
}
const actions = {
  "richard-obgyn": "查看作品",
  roster: "试排一周",
  follow: "处理清单",
};
function App() {
  const [profile, setProfile, profileTemp] = standalone
    ? useBrowserState("ph-doctor-v4", null)
    : state(null);
  const publishAfter = React.useRef(false);
  function beginPublish() {
    if (profile) open("publish");
    else {
      publishAfter.current = true;
      open("doctor");
    }
  }
  const [progress, saveProgress, progressTemp] = useBrowserState(
    "ph-tasks-v3",
    {},
  );
  const [metrics, saveMetrics] = useBrowserState("ph-metrics-v3", {});
  const session = React.useRef({});
  function count(id, step) {
    if (!["roster", "follow"].includes(id)) return;
    if (step === "open") session.current = {};
    const counters = { ...metrics[id] };
    for (const key of step === "complete" ? ["start", "complete"] : [step]) {
      if (!session.current[key]) {
        counters[key] = (counters[key] || 0) + 1;
        session.current[key] = true;
      }
    }
    saveMetrics({ ...metrics, [id]: counters });
  }
  function updateTask(value, step) {
    saveProgress({
      ...progress,
      [dialog]: step === "reset" ? undefined : value,
    });
    if (step !== "reset") count(dialog, step);
  }
  async function register(info) {
    try {
      const result = standalone
        ? {
            ...info,
            id:
              profile?.id ||
              "doctor-" + crypto.getRandomValues(new Uint32Array(4)).join("-"),
            revision: Date.now(),
          }
        : await api("profile", { profile: info });
      setProfile(result);
      nav(2, 1);
      show("welcome");
    } catch (e) {
      notify(e.message);
    }
  }
  async function sync() {
    if (!standalone) setProfile(await api("profile", {}));
    await refresh();
  }
  async function applyResults(results) {
    for (const r of results) {
      if (r.type === "doctor")
        setProfile({ ...profile, status: r.status, reason: r.reason });
      else
        await api("review", { id: r.id, status: r.status, reason: r.reason });
    }
    await refresh();
  }
  async function finish(ids) {
    try {
      for (const id of ids)
        if (!tools.find((t) => t.id === id)?.saved)
          await api("react", { id, action: "star", active: true });
      await refresh();
      nav(2, 1);
      show(publishAfter.current ? "publish" : "");
      publishAfter.current = false;
      notify(ids.length ? "已更新我的工具箱" : "欢迎使用工作台");
    } catch (e) {
      notify(e.message);
    }
  }
  const [tools, set] = state([]),
    [page, go] = state(0),
    [tab, choose] = state(0),
    [q, search] = state(""),
    [dept, filter] = state(allDept),
    [kind, sort] = state(allKind),
    [dialog, open] = state(location.hash.slice(1)),
    [toast, notify] = state("");
  const refresh = () =>
    api("tools")
      .then(set)
      .catch((e) => notify(e.message));
  effect(() => {
    refresh().then(() => {
      if (!standalone)
        api("profile", {})
          .then(setProfile)
          .catch((e) => notify(e.message));
    });
    const listener = () => {
      refresh();
      open(location.hash.slice(1));
    };
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);
  effect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  const active = tools.find((t) => t.id === dialog),
    editing = tools.find((t) => t.mine && "edit-" + t.id === dialog);
  function show(id = "") {
    if (!standalone)
      history.replaceState(null, "", location.pathname + (id ? "#" + id : ""));
    open(id);
  }
  function reset() {
    filter(allDept);
    sort(allKind);
    search("");
  }
  function nav(p, tab = 0) {
    go(p);
    choose(tab);
    if (p === 2 || page === 2 || p === page) reset();
    else search("");
    window.scrollTo(0, 0);
  }
  effect(() => {
    if (active && ["roster", "follow"].includes(active.id))
      count(active.id, "open");
  }, [active?.id]);
  const view = (t) => show(t.id);
  async function react(t, action) {
    const active = !(action === "star" ? t.saved : t.interested);
    try {
      await api("react", { id: t.id, action, active });
      await refresh();
      notify(
        action === "star"
          ? active
            ? "已添加到我的收藏"
            : "已取消收藏"
          : active
            ? "已登记订阅意向，未扣款"
            : "已取消订阅意向",
      );
    } catch (e) {
      notify(e.message);
    }
  }
  async function remove(t) {
    try {
      await api("remove", { id: t.id });
      show();
      refresh();
      notify("工具已下架");
    } catch (e) {
      notify(e.message);
    }
  }
  const visible = tools.filter((t) => !t.status || t.status === "已通过");
  const ranked = [...visible].sort((a, b) => b.week - a.week);
  const relevance = (t) =>
    Number(!!actions[t.id]) * 3 +
    Number(!!t.url) * 2 +
    Number(t.dept === profile?.dept) * 6 +
    Number(t.kind === profile?.focus) * 4 +
    Number(t.mode === "builtin");
  const recommendations = [...visible].sort(
    (a, b) => relevance(b) - relevance(a),
  );
  const list =
    page === 1
      ? ranked
      : page === 2
        ? tools.filter((t) => (tab ? t.saved : t.mine))
        : tab === 1
          ? [...visible].sort((a, b) => b.created - a.created)
          : tab === 2
            ? visible.filter((t) => t.saved)
            : recommendations;
  const recent = visible.filter((t) => progress[t.id]);
  const candidates = list.filter((t) => matches(t, allDept, allKind, q));
  const results = candidates.filter((t) => matches(t, dept, kind));
  const filtered = dept !== allDept || kind !== allKind || !!q.trim();
  const weekly = ranked.filter((t) => matches(t, dept, kind));
  const mine = tools.filter((t) => t.mine);
  const tabs =
    page === 2
      ? ["我的发布", "我的收藏"]
      : ["精选推荐", "最新发布", "我的收藏"];
  return (
    <>
      <header>
        <div className="container head row">
          <button className="brand" onClick={() => nav(0)}>
            <img src={import.meta.env.LOGO_SRC || "/logo.svg"} />
            山甲医院
          </button>
          {standalone && <span className="demoBadge">离线体验</span>}
          <nav>
            {pages.map((p, i) => (
              <button
                className={page === i ? "current" : ""}
                key={p}
                onClick={() => nav(i)}
              >
                {p}
              </button>
            ))}
          </nav>
          <button className="primary publish" onClick={beginPublish}>
            <Plus size={19} />
            发布工具
          </button>
          <button
            className="register"
            onClick={() => (profile ? nav(2, 1) : open("doctor"))}
          >
            {profile ? (
              <>
                <Avatar size={29} />
                <span>{profile.name}</span>
              </>
            ) : (
              <>
                <UserRoundPlus size={17} />
                医生注册
              </>
            )}
          </button>
        </div>
      </header>
      <main className="container">
        {page === 0 ? (
          <section className="hero">
            <img
              className="art"
              src={import.meta.env.HERO_SRC || "/hero.svg"}
              alt="使用电脑的山甲医生"
            />
            <div className="intro">
              <h1>
                发现医生创造的
                <span>
                  好工具
                  <svg viewBox="0 0 126 12">
                    <path
                      d="M3 9Q55 -1 122 6"
                      stroke="#ffbf37"
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>
                </span>
              </h1>
              <p>从值班排班到随访管理，用示例数据体验医生自研工具。</p>
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();

                  document
                    .querySelector(".browse")
                    .scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Search size={21} />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                  placeholder="搜索工具、专科、类别或医生…"
                />
                <button className="primary">搜索</button>
              </form>
            </div>
          </section>
        ) : (
          <div className="pageHeading">
            <h1>{page === 1 ? "本周人气榜" : "我的工作台"}</h1>
            <p>
              {page === 1
                ? "按近 7 天打开次数排序，内置工具含模拟基数。热度仅代表关注度。"
                : standalone
                  ? "发布、收藏和反馈留在本地浏览器，不会上传。浏览器禁用存储时仅本次打开有效。"
                  : "管理当前浏览器身份下的工具、收藏和订阅意向。"}
            </p>
            {page === 2 && tab === 0 && (
              <div className="stats">
                {["我的作品", "累计打开", "收到收藏", "订阅意向"].map(
                  (x, i) => (
                    <div key={i}>
                      {x}
                      <b>
                        {i
                          ? mine.reduce(
                              (v, t) =>
                                v + t[["", "views", "stars", "leads"][i]],
                              0,
                            )
                          : mine.length}
                      </b>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        )}
        {(profileTemp || progressTemp) && (
          <p className="notice">
            浏览器不允许本地存储，本次资料与任务进度仅在页面打开时保留。
          </p>
        )}
        {page === 2 &&
          (profile ? (
            <DoctorHome
              profile={profile}
              tools={tools}
              metrics={metrics}
              edit={() => open("doctor")}
              again={() => open("welcome")}
              publish={beginPublish}
              view={view}
              refresh={sync}
              offline={standalone}
              apply={applyResults}
            />
          ) : (
            <button
              className="identityBar panel"
              onClick={() => open("doctor")}
            >
              <ShieldCheck size={20} />
              注册医生资料，设置专科与常用场景
              <ChevronRight size={18} />
            </button>
          ))}
        {page !== 1 && recent.length > 0 && (
          <div className="resume panel">
            <b>继续上次任务</b>
            {recent.map((t) => (
              <button key={t.id} onClick={() => view(t)}>
                {t.name}
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        )}
        <Directory
          key={page}
          items={candidates}
          dept={dept}
          kind={kind}
          setDept={filter}
          setKind={sort}
        />
        <div className={page === 0 ? "layout" : ""}>
          <div className="browse">
            {page !== 1 && (
              <div className="toolbar row">
                <div className="tabs">
                  {tabs.map((x, i) => (
                    <button
                      key={x}
                      onClick={() => choose(i)}
                      className={i === tab ? "current" : ""}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                <div className="resultCount" aria-live="polite">
                  共 {results.length} 个工具
                </div>
              </div>
            )}
            {filtered && (
              <div className="query row">
                {dept !== allDept && (
                  <button onClick={() => filter(allDept)}>
                    {dept}
                    <X size={13} />
                  </button>
                )}
                {kind !== allKind && (
                  <button onClick={() => sort(allKind)}>
                    {kind}
                    <X size={13} />
                  </button>
                )}
                {q.trim() && <span>找到 {results.length} 个相关工具</span>}
                <button onClick={reset}>清空筛选</button>
              </div>
            )}
            <div
              className={
                page === 1
                  ? "bigRank panel"
                  : "cards " + (page === 2 ? "four" : "")
              }
            >
              {results.map((t, i) =>
                page === 1 ? (
                  <button className="line" key={t.id} onClick={() => view(t)}>
                    <em>{i + 1}</em>
                    <Icon i={t.icon} />
                    <div>
                      <b>{t.name}</b>
                      <small>
                        {t.dept} · {t.kind} · {t.author}
                      </small>
                    </div>
                    <span>{fmt(t.week)} 次体验</span>
                    <ChevronRight />
                  </button>
                ) : (
                  <article className="card panel" key={t.id}>
                    <div className="row cardTop">
                      <Icon i={t.icon} />
                      <div className="identity">
                        <h3 title={t.name}>
                          <button onClick={() => view(t)}>{t.name}</button>
                        </h3>
                        <div className="badges">
                          <span className="tag">{t.dept}</span>
                          <span className="tag category">{t.kind}</span>
                        </div>
                      </div>
                      <button
                        aria-label={t.saved ? "取消收藏" : "收藏"}
                        className={"save " + (t.saved ? "blue" : "")}
                        onClick={() => react(t, "star")}
                      >
                        <Bookmark
                          size={19}
                          fill={t.saved ? "currentColor" : "none"}
                        />
                      </button>
                    </div>
                    <p>{t.desc}</p>
                    <div className="author row">
                      {t.url ? (
                        <b className="initial">R</b>
                      ) : (
                        <Avatar
                          i={[0, 1, 2, 3, 4, 5, 0, 7, 8, 4, 0, 8, 0, 3][t.icon]}
                        />
                      )}
                      <span>{t.author}</span>
                      <small>{t.title}</small>
                    </div>
                    <div className="cardFoot row">
                      <span title="体验次数">
                        {t.url ? <ExternalLink /> : <Play />}
                        {t.url ? "外部链接" : fmt(t.views)}
                      </span>
                      <span title="收藏数">
                        <Bookmark />
                        {fmt(t.stars)}
                      </span>
                      <button onClick={() => view(t)}>
                        {actions[t.id] ||
                          (t.mode === "link" ? "查看外链" : "立即体验")}
                        <ArrowRight />
                      </button>
                    </div>
                    {page === 2 && t.mine && (
                      <small>
                        {t.status && t.status + " · "}反馈 {t.comments} ·
                        订阅意向 {t.leads}
                      </small>
                    )}
                  </article>
                ),
              )}
            </div>
            {!results.length && (
              <div className="empty panel">
                <LayoutGrid />
                <h3>
                  {filtered
                    ? "暂无匹配的工具"
                    : page === 2 && !tab
                      ? "还没有发布工具"
                      : "暂无工具"}
                </h3>
                <button
                  className="primary"
                  onClick={() =>
                    filtered
                      ? reset()
                      : page === 2 && !tab && !list.length
                        ? beginPublish()
                        : nav(0)
                  }
                >
                  {filtered
                    ? "清空筛选"
                    : page === 2 && !tab && !list.length
                      ? "发布第一个工具"
                      : "浏览全部工具"}
                </button>
                {page === 0 && filtered && (
                  <button onClick={beginPublish}>发布相关工具</button>
                )}
              </div>
            )}
          </div>
          {page === 0 && (
            <aside>
              <section className="panel weekly">
                <div className="row">
                  <Flame color="#ff7036" fill="#ff893e" size={22} />
                  <h3>
                    {dept !== allDept || kind !== allKind
                      ? "分类人气榜"
                      : "本周人气榜"}
                  </h3>
                  <button onClick={() => nav(1)}>
                    查看全部
                    <ChevronRight size={15} />
                  </button>
                </div>
                {!weekly.length && (
                  <p className="muted">当前分类暂无上榜工具</p>
                )}
                {weekly.slice(0, 5).map((t, i) => (
                  <button className="line" key={t.id} onClick={() => view(t)}>
                    <em>{i + 1}</em>
                    <Icon i={t.icon} size={34} />
                    <b>{t.name}</b>
                    <span>
                      <Flame size={14} />
                      {fmt(t.week)}
                    </span>
                  </button>
                ))}
              </section>
              <button className="guide" onClick={() => open("guide")}>
                <div>
                  <h3>工具发布指南</h3>
                  <p>把你的创意分享给同行</p>
                  <span>
                    了解详情 <ArrowRight size={16} />
                  </span>
                </div>
                <div className="book">
                  <BookOpen size={48} strokeWidth={2.2} />
                </div>
              </button>
            </aside>
          )}
        </div>
        <footer>
          山甲医院 ·
          原型演示　除注明来源的外部作品外，示例作者及热度为模拟数据，工具仅供学习交流，不能替代临床判断。
        </footer>
      </main>
      {(dialog === "publish" || editing) && (
        <Publish
          profile={profile}
          dept={dept}
          kind={kind}
          existing={editing}
          close={() => show(editing?.id)}
          done={async (id) => {
            await refresh();
            nav(2);
            show(id);
            notify(
              standalone
                ? "已提交 · 可在工作台导出审核申请"
                : "已提交，请在工作台查看审核状态",
            );
          }}
        />
      )}
      {dialog === "guide" && (
        <Modal close={() => show()}>
          <h2>工具发布指南</h2>
          <h3>1. 准备工具</h3>
          <p>
            将 HTML、CSS 与 JavaScript 合并在一个文件中，可直接上传 HTML
            或上传以 index.html 为入口的 ZIP。支持入口直接引用的本地 CSS、普通
            JS 和常见位图，不支持模块导入和外部依赖。压缩、解压及合并后均限 1
            MB。已有网站请使用 HTTPS 链接。
          </p>
          <AIGuide notify={notify} />
          <h3>2. 标明依据和限制</h3>
          <p>
            注明专科、适用范围和资料来源。使用虚构数据验证边界情况，删除密钥和患者信息。请确保拥有发布权。
          </p>
          <h3>3. 预览并发布</h3>
          {standalone ? (
            <p>
              点击“填入示例”可直接试用发布流程。作品与反馈只在本地可见。请勿打开不受信任的工具或填写真实患者数据。
            </p>
          ) : (
            <>
              <p>
                检查运行效果再发布。到工作台查看体验、反馈与订阅意向。当前身份仅保存在本浏览器，清除
                Cookie 将失去管理权限。
              </p>
            </>
          )}
          <button className="primary" onClick={beginPublish}>
            开始发布
            <ArrowRight />
          </button>
        </Modal>
      )}
      {dialog === "doctor" && (
        <Modal
          close={() => {
            publishAfter.current = false;
            show();
          }}
        >
          <DoctorForm profile={profile} submit={register} />
        </Modal>
      )}
      {dialog === "welcome" && profile && (
        <Modal
          close={() => {
            publishAfter.current = false;
            show();
          }}
        >
          <Welcome
            profile={profile}
            Icon={Icon}
            finish={finish}
            suggestions={recommendations.slice(0, 4)}
          />
        </Modal>
      )}
      {active && (
        <Detail
          progress={progress}
          onTask={updateTask}
          edit={() => open("edit-" + active.id)}
          key={active.id}
          t={active}
          close={() => show()}
          react={react}
          refresh={refresh}
          notify={notify}
          remove={remove}
        />
      )}
      {dialog &&
        !active &&
        !editing &&
        !["publish", "guide", "doctor", "welcome"].includes(dialog) &&
        tools.length > 0 && (
          <Modal close={() => show()}>该工具不存在或已下架。</Modal>
        )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
