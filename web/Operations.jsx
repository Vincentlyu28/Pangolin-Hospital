import React, { useState } from "react";
import {
  UserRoundPlus,
  CheckCircle2,
  ArrowRight,
  Download,
  Upload,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { requestsFor, downloadPacket, packet } from "./reviews";
import { departments } from "./directory";

export function useBrowserState(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  const [volatile, flag] = useState(false);
  function change(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      flag(true);
    }
    set(next);
  }
  return [value, change, volatile];
}
export function DoctorForm({ profile, submit }) {
  const [info, set] = useState(
    profile || {
      name: "",
      dept: "妇产科",
      title: "主治医师",
      hospital: "",
      focus: "科研教学",
    },
  );
  const input = (key) => ({
    required: true,
    value: info[key],
    onChange: (e) => set({ ...info, [key]: e.target.value }),
  });
  return (
    <>
      <h2>{profile ? "医生资料" : "医生注册"}</h2>
      <p>仅演示注册与审核流程。请填写虚构资料，无需手机号或执业证件。</p>
      {profile && (
        <div className="demoTip">
          <span>资料状态 · {profile.status}</span>
          {profile.reason && <span>审核意见 · {profile.reason}</span>}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit({
            ...info,
            name: info.name.trim(),
            hospital: info.hospital.trim(),
            status: "待审核",
            reason: "",
          });
        }}
      >
        <div className="fields">
          <label>
            医生昵称
            <input
              {...input("name")}
              maxLength={12}
              placeholder="例如 江医生"
            />
          </label>
          <label>
            示例机构
            <input
              {...input("hospital")}
              maxLength={32}
              placeholder="例如 山甲教学医院"
            />
          </label>
          <label>
            所在专科
            <select {...input("dept")}>
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            职称
            <select {...input("title")}>
              {["住院医师", "主治医师", "副主任医师", "主任医师", "其他"].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
        </div>
        <label>
          常用场景
          <select {...input("focus")}>
            {[
              "科室管理",
              "随访管理",
              "科研教学",
              "医学计算",
              "患者教育",
              "量表评估",
              "记录助手",
              "单位换算",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <p>
          提交后，首页会优先展示相关专科与常用场景。资料变更后需重新模拟审核。
        </p>
        <div className="workTitle">
          <button
            type="button"
            className="blue"
            onClick={() =>
              set({ ...info, name: "江医生", hospital: "山甲教学医院" })
            }
          >
            填入示例资料
          </button>
          <button
            className="primary"
            disabled={!info.name.trim() || !info.hospital.trim()}
          >
            <UserRoundPlus />
            {profile ? "重新提交资料" : "完成注册"}
          </button>
        </div>
      </form>
    </>
  );
}

export function Welcome({ profile, suggestions, finish, Icon }) {
  const [ids, select] = useState(suggestions.slice(0, 2).map((t) => t.id));
  const [busy, wait] = useState(false);
  return (
    <section className="welcome">
      <div className="welcomeHead">
        <CheckCircle2 size={30} />
        <h2>欢迎，{profile.name}</h2>
      </div>
      <p>注册资料已提交。资质审核期间可以先体验工具、收藏或准备作品。</p>
      <h3>选择你的常用工具</h3>
      <small>
        {profile.dept} · {profile.focus}　可多选，也可以稍后再添加。
      </small>
      <div className="pickList">
        {suggestions.map((t) => (
          <button
            key={t.id}
            aria-pressed={ids.includes(t.id)}
            onClick={() =>
              select(
                ids.includes(t.id)
                  ? ids.filter((i) => i !== t.id)
                  : [...ids, t.id],
              )
            }
          >
            <Icon i={t.icon} size={40} />
            <div>
              <b>{t.name}</b>
              <small>
                {t.dept} · {t.kind}
              </small>
            </div>
            <CheckCircle2 size={20} />
          </button>
        ))}
      </div>
      <button
        className="primary fill"
        disabled={busy}
        onClick={async () => {
          wait(true);
          await finish(ids);
          wait(false);
        }}
      >
        {ids.length ? "加入工具箱并进入工作台" : "进入我的工作台"}
        <ArrowRight size={16} />
      </button>
    </section>
  );
}
export function DoctorHome({
  profile,
  edit,
  again,
  publish,
  tools,
  view,
  refresh,
  apply,
  offline,
  metrics,
}) {
  const [message, say] = useState("");
  const [loading, wait] = useState(false);
  const pending = requestsFor(profile, tools);
  async function read(file) {
    if (!file) return;
    try {
      const decisions = await packet(file, "review-results");
      const updated = decisions.filter((r) =>
        pending.some(
          (x) =>
            x.id === r.id && x.type === r.type && x.revision === r.revision,
        ),
      );
      if (!updated.length)
        throw Error("没有匹配当前版本的待审核记录，请核对申请文件。");
      await apply(updated);
      say("已更新 " + updated.length + " 条审核结果");
    } catch (e) {
      say(e.message);
    }
  }
  const saved = tools.filter(
    (t) => t.saved && (!t.status || t.status === "已通过"),
  );
  return (
    <section className="doctorHome panel">
      <div className="workTitle">
        <div>
          <h3>
            {profile.name}　<span className="tag">资料{profile.status}</span>
          </h3>
          <small>
            {profile.hospital} · {profile.dept} · {profile.title}
          </small>
        </div>
        <button className="blue" onClick={edit}>
          {profile.status === "已退回" ? "修改后重新提交" : "编辑资料"}
          <ChevronRight size={16} />
        </button>
      </div>
      {profile.reason && <p className="notice">审核意见 · {profile.reason}</p>}
      <div className="workTitle">
        <b>我的工具箱</b>
        <button className="blue" onClick={again}>
          添加推荐工具
        </button>
      </div>
      <div className="pinned">
        {saved.map((t) => (
          <button key={t.id} onClick={() => view(t)}>
            {t.name}
            <ArrowRight size={14} />
          </button>
        ))}
        {!saved.length && <small>收藏工具后可在这里快速打开。</small>}
      </div>
      <div className="workTitle">
        <button className="primary" onClick={publish}>
          发布我的工具
        </button>
        {!offline && (
          <button
            disabled={loading}
            onClick={async () => {
              wait(true);
              try {
                await refresh();
                say("已刷新审核状态");
              } catch (e) {
                say(e.message);
              } finally {
                wait(false);
              }
            }}
          >
            <RefreshCw size={15} />
            刷新审核状态
          </button>
        )}
      </div>
      {offline && (
        <details>
          <summary>离线审核 · {pending.length} 项待处理</summary>
          <p>
            两个 HTML
            文件独立运行。导出虚构资料与投稿摘要，在管理端导入申请并审核，再将结果文件导入这里。无需等待即可使用工具箱。
          </p>
          <div className="row">
            <button
              className="blue"
              disabled={!pending.length}
              onClick={() => downloadPacket("review-requests", pending)}
            >
              <Download size={16} />
              导出申请
            </button>
            <label className="importFile">
              <Upload size={16} />
              导入结果
              <input
                type="file"
                accept=".json"
                hidden
                onChange={(e) => {
                  read(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </details>
      )}
      {message && <p role="status">{message}</p>}
      <details>
        <summary>本机任务统计</summary>
        <table className="metrics">
          <thead>
            <tr>
              <th>工具</th>
              <th>打开</th>
              <th>开始</th>
              <th>完成</th>
            </tr>
          </thead>
          <tbody>
            {["roster", "follow"].map((id) => (
              <tr key={id}>
                <td>{id === "roster" ? "科室夜班排班" : "随访任务台"}</td>
                {["open", "start", "complete"].map((k) => (
                  <td key={k}>{metrics[id]?.[k] || 0}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
