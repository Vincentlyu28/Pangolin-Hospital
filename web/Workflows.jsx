import React, { useState } from "react";
import {
  CalendarDays,
  ClipboardCheck,
  Download,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import {
  team,
  weekdays,
  arrange,
  warnings,
  cases,
  bucket,
  transition,
} from "./workflows";
function exportRows(name, rows) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.download = name + ".csv";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const initial = { blocked: [0, 6, 13, 23], limit: 2, plan: null };
function Shifts({ value = initial, change }) {
  const { blocked, limit, plan } = value;
  const [error, setError] = useState("");
  const problems = plan ? warnings(plan, blocked, limit) : [];
  function edit(patch) {
    setError("");
    change({ ...value, ...patch }, "start");
  }
  function solve() {
    const result = arrange(blocked, limit);
    setError(
      result ? "" : "没有可行排班。检查是否全员不可用，或调高每周上限。",
    );
    change({ ...value, plan: result }, result ? "complete" : "start");
  }
  return (
    <div className="workflow">
      <div className="workTitle">
        <b>① 设置夜班约束</b>
        <label>
          每人上限
          <select
            aria-label="每人每周上限"
            value={limit}
            onChange={(e) => edit({ limit: +e.target.value })}
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} 班
              </option>
            ))}
          </select>
        </label>
      </div>
      <small>
        点击格子切换可用状态。每天 1
        人，不连排，优先均衡班次。仅模拟单周，不含跨周规则。
      </small>
      <div className="roster">
        <span />
        {weekdays.map((d) => (
          <span key={d}>{d}</span>
        ))}
        {team.map((n, i) => (
          <React.Fragment key={n}>
            <span>{n}</span>
            {weekdays.map((d, j) => {
              const key = j * 4 + i,
                off = blocked.includes(key);
              return (
                <button
                  key={d}
                  aria-label={n + d + "不可用"}
                  aria-pressed={off}
                  className={off ? "off" : plan?.[j] === i ? "night" : ""}
                  onClick={() =>
                    edit({
                      blocked: off
                        ? blocked.filter((x) => x !== key)
                        : [...blocked, key],
                    })
                  }
                >
                  {off ? "休" : plan?.[j] === i ? "班" : "·"}
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="workTitle">
        <button className="primary" onClick={solve}>
          <CalendarDays />
          {plan ? "重新排班" : "生成排班表"}
        </button>
        <button
          onClick={() => {
            setError("");
            change(initial, "reset");
          }}
        >
          重置示例
        </button>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {plan && (
        <>
          <div className="workTitle">
            <b>② 调班与冲突校验</b>
            <button
              className="blue"
              disabled={!!problems.length}
              onClick={() =>
                exportRows("模拟夜班表", [
                  ["日期", "夜班"],
                  ...plan.map((v, i) => [weekdays[i], team[v]]),
                ])
              }
            >
              <Download />
              导出 CSV
            </button>
          </div>
          <div className="swaps">
            {plan.map((v, i) => (
              <label key={i}>
                {weekdays[i]}
                <select
                  aria-label={weekdays[i] + "夜班"}
                  value={v}
                  onChange={(e) =>
                    edit({
                      plan: plan.map((p, j) => (j === i ? +e.target.value : p)),
                    })
                  }
                >
                  {team.map((name, j) => (
                    <option key={j} value={j}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className={problems.length ? "conflicts" : "success"}>
            {problems.length
              ? problems.join("、")
              : "无冲突 · " +
                team
                  .map(
                    (n, i) =>
                      n + " " + plan.filter((x) => x === i).length + " 班",
                  )
                  .join("　")}
          </div>
        </>
      )}
    </div>
  );
}
function Follow({ value = { day: 0, rows: cases }, change }) {
  const [filter, set] = useState("全部");
  const { day, rows } = value;
  const visible = rows.filter(
    (r) => filter === "全部" || bucket(r, day) === filter,
  );
  const pending = rows.filter((r) => r.status !== "已完成" && r.due <= day);
  function update(r, action) {
    change(
      {
        day,
        rows: rows.map((x) =>
          r.code === x.code ? transition(x, action, day) : x,
        ),
      },
      action === "撤销完成" ? "start" : "complete",
    );
  }
  return (
    <div className="workflow">
      <div className="workTitle">
        <b>
          模拟第 {day + 1} 天 · {pending.length} 项需处理
        </b>
        <button
          className="blue"
          onClick={() => {
            set("全部");
            change({ day: day + 1, rows }, "start");
          }}
        >
          <RefreshCw />
          模拟下一天
        </button>
      </div>
      <small>
        仅使用虚构编号。标记未接通后次日重试，预约后天则延后两天。不会向任何人发送通知。
      </small>
      <div className="workTabs">
        {["全部", "已逾期", "今日", "待跟进", "已完成"].map((x) => (
          <button key={x} aria-pressed={filter === x} onClick={() => set(x)}>
            {x}{" "}
            {x === "全部"
              ? rows.length
              : rows.filter((r) => bucket(r, day) === x).length}
          </button>
        ))}
      </div>
      <div className="queue">
        {visible.map((r) => (
          <div className="task" key={r.code}>
            <div>
              <b>{r.code}</b>{" "}
              <span
                className={
                  "taskStatus " + (bucket(r, day) === "已逾期" ? "late" : "")
                }
              >
                {bucket(r, day)}
              </span>
              <small>
                {r.status} · 已联系 {r.attempts} 次
                {r.status !== "已完成" && r.due > day
                  ? " · 第 " + (r.due + 1) + " 天到期"
                  : ""}
              </small>
            </div>
            <div>
              {r.status === "已完成" ? (
                <button onClick={() => update(r, "撤销完成")}>撤销完成</button>
              ) : (
                <>
                  <button onClick={() => update(r, "未接通")}>未接通</button>
                  <button onClick={() => update(r, "已预约")}>预约后天</button>
                  <button className="blue" onClick={() => update(r, "已完成")}>
                    <CheckCircle2 />
                    完成
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {!visible.length && <p>此分组暂无任务</p>}
      </div>
      <div className="workTitle">
        <button
          className="blue"
          disabled={!visible.length}
          onClick={() =>
            exportRows("随访演示清单", [
              ["示例编号", "分组", "进度", "联系次数"],
              ...visible.map((r) => [
                r.code,
                bucket(r, day),
                r.status,
                r.attempts,
              ]),
            ])
          }
        >
          <Download />
          导出当前清单
        </button>
        <button
          onClick={() => {
            set("全部");
            change(undefined, "reset");
          }}
        >
          重置示例
        </button>
      </div>
    </div>
  );
}
export default function Workflows({ id, value, change }) {
  const Component = id === "roster" ? Shifts : Follow;
  return (
    <>
      <Component value={value} change={change} />
      <small className="workHint">
        <ClipboardCheck size={15} />{" "}
        进度保留在此浏览器，可从首页继续。禁止用于真实工作安排。
      </small>
    </>
  );
}
