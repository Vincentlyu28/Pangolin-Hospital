import React, { useState } from "react";
const steps = [
  "整理本次就诊想咨询的问题",
  "准备既往检查报告及病历资料",
  "列出现用药物和已知过敏情况",
  "核对预约时间、地点及所需证件",
];
function Checklist() {
  const [checked, set] = useState([]);
  return (
    <section className="practice">
      {steps.map((s) => (
        <label key={s} className="row">
          <input
            type="checkbox"
            checked={checked.includes(s)}
            onChange={(e) =>
              set(
                e.target.checked
                  ? [...checked, s]
                  : checked.filter((v) => v !== s),
              )
            }
          />
          {s}
        </label>
      ))}
      <div className="result">
        已准备{" "}
        <strong>
          {checked.length} / {steps.length}
        </strong>{" "}
        项<button onClick={() => set([])}>重新开始</button>
      </div>
      <small>只核对准备事项，请勿上传资料。关闭窗口后勾选记录自动清空。</small>
    </section>
  );
}
function Scale() {
  const [score, set] = useState(null);
  return (
    <section className="practice">
      <h3>数字疼痛评分（NRS）</h3>
      <p>
        演示时，选择一个数字模拟疼痛程度。0 表示无痛，10
        表示能想象到的最剧烈疼痛。
      </p>
      <div className="score">
        {Array.from({ length: 11 }, (_, i) => (
          <button key={i} aria-pressed={score === i} onClick={() => set(i)}>
            {i}
          </button>
        ))}
      </div>
      <div className="result">
        示例评分<strong>{score === null ? "尚未选择" : score + " / 10"}</strong>
        <button onClick={() => set(null)}>重置</button>
      </div>
      <small>仅演示自述评分的记录方式，不作病因判断或治疗建议。</small>
    </section>
  );
}
export default function Practice({ id }) {
  if (id === "lesson")
    return (
      <iframe
        title="教学计时器"
        sandbox="allow-scripts"
        src={import.meta.env.EXAMPLE_HTML ? undefined : "/example.html"}
        srcDoc={import.meta.env.EXAMPLE_HTML}
      />
    );
  return id === "pain" ? <Scale /> : <Checklist />;
}
