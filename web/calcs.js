const fixed = (x, n = 1) => Number(x.toFixed(n));
export const calcs = {
  map: {
    fields: [
      ["收缩压 (mmHg)", 120, 1, 350],
      ["舒张压 (mmHg)", 80, 1, 250],
    ],
    formula: "MAP ≈ (收缩压 + 2 × 舒张压) ÷ 3，适用于常规心率下的估算。",
    calc: (s, d) =>
      s > d ? fixed((s + 2 * d) / 3) + " mmHg" : "收缩压须大于舒张压",
  },
  egfr: {
    fields: [
      ["年龄 (岁)", 50, 18, 110],
      ["性别", "男", ["男", "女"]],
      ["血清肌酐", 88.4, 0.01, 5000],
      ["肌酐单位", "μmol/L", ["μmol/L", "mg/dL"]],
    ],
    formula:
      "CKD-EPI 2021 肌酐公式（成人） · 142 × min(Scr/κ, 1)ᵅ × max(Scr/κ, 1)⁻¹·² × 0.9938^年龄 × 女性系数。Scr 采用 mg/dL，女性 κ=0.7、α=−0.241、系数=1.012，男性 κ=0.9、α=−0.302、系数=1。不适用于急性肾损伤。",
    calc: (a, s, c, u) => {
      const f = s === "女",
        x = c / (u === "mg/dL" ? 1 : 88.4) / (f ? 0.7 : 0.9);
      return (
        fixed(
          142 *
            Math.min(x, 1) ** (f ? -0.241 : -0.302) *
            Math.max(x, 1) ** -1.2 *
            0.9938 ** a *
            (f ? 1.012 : 1),
        ) + " mL/min/1.73 m²"
      );
    },
  },
  bsa: {
    fields: [
      ["身高 (cm)", 110, 20, 220],
      ["体重 (kg)", 18, 0.2, 200],
    ],
    formula: "Mosteller 公式 · √(身高 cm × 体重 kg ÷ 3600)",
    calc: (h, w) => fixed(Math.sqrt((h * w) / 3600), 3) + " m²",
  },
  preg: {
    fields: [
      ["末次月经首日", "2026-03-01", "date"],
      ["平均周期 (天)", 28, 21, 35],
    ],
    formula:
      "末次月经首日 + 280 天 + (平均周期 − 28) 天，仅用于周期规律时的估算。",
    calc: (d, c) =>
      new Date(Date.parse(d) + (252 + c) * 86400000).toISOString().slice(0, 10),
  },
  glu: {
    fields: [
      ["血糖浓度", 5.6, 0, 2000],
      ["原单位", "mmol/L", ["mmol/L", "mg/dL"]],
    ],
    formula: "1 mmol/L 葡萄糖 ≈ 18.016 mg/dL",
    calc: (v, u) =>
      u === "mmol/L"
        ? fixed(v * 18.016, 2) + " mg/dL"
        : fixed(v / 18.016, 2) + " mmol/L",
  },
  bmi: {
    fields: [
      ["身高 (cm)", 170, 50, 260],
      ["体重 (kg)", 65, 10, 500],
    ],
    formula: "BMI = 体重 (kg) ÷ 身高² (m²)",
    calc: (h, w) => fixed(w / (h / 100) ** 2) + " kg/m²",
  },
  qt: {
    fields: [
      ["QT (ms)", 400, 50, 1000],
      ["心率 (次/分)", 75, 10, 300],
      ["公式", "Bazett", ["Bazett", "Fridericia"]],
    ],
    formula:
      "RR = 60 ÷ 心率。QTc = QT ÷ RRⁿ，Bazett 取 n=1/2，Fridericia 取 n=1/3。",
    calc: (q, r, m) =>
      fixed(q / (60 / r) ** (m === "Bazett" ? 0.5 : 1 / 3)) + " ms",
  },
  water: {
    fields: [
      ["摄入量 (mL)", 1800, 0, 50000],
      ["排出量 (mL)", 1600, 0, 50000],
    ],
    formula: "24 小时液体平衡量 = 摄入量 − 排出量",
    calc: (a, b) => fixed(a - b, 2) + " mL",
  },
  temp: {
    fields: [
      ["温度", 37, -273.15, 1000],
      ["原单位", "℃", ["℃", "℉"]],
    ],
    formula: "℉ = ℃ × 1.8 + 32",
    calc: (v, u) =>
      u === "℃"
        ? fixed(v * 1.8 + 32, 2) + " ℉"
        : fixed((v - 32) / 1.8, 2) + " ℃",
  },
};
