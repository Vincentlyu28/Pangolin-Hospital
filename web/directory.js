// The browse panel and publisher use the same vocabulary.
export const departments = [
  "心血管科",
  "肾内科",
  "儿科",
  "妇产科",
  "内分泌科",
  "营养科",
  "护理科",
  "全科",
  "疼痛科",
  "神经内科",
  "呼吸科",
  "消化科",
  "血液科",
  "风湿免疫科",
  "肿瘤科",
  "感染科",
  "普外科",
  "骨科",
  "神经外科",
  "泌尿外科",
  "胸外科",
  "麻醉科",
  "急诊科",
  "重症医学科",
  "皮肤科",
  "眼科",
  "耳鼻喉科",
  "口腔科",
  "精神科",
  "康复科",
  "中医科",
  "医学影像科",
  "检验科",
  "药学部",
  "其他",
];
export const kinds = [
  "医学计算",
  "量表评估",
  "单位换算",
  "记录助手",
  "患者教育",
  "科研教学",
  "随访管理",
  "文书助手",
  "科室管理",
  "其他",
];
export const allDept = "全部专科",
  allKind = "全部类别";
const aliases = {
  心血管科: "心内科 心血管内科 心脏科",
  肾内科: "肾脏内科 肾病科",
  妇产科: "妇科 产科",
  医学计算: "计算器",
  量表评估: "评分 量表 评估",
  患者教育: "宣教 患教",
  科研教学: "带教",
  记录助手: "记录工具",
};
export function matches(tool, dept = allDept, kind = allKind, q = "") {
  if (
    (dept !== allDept && dept !== tool.dept) ||
    (kind !== allKind && kind !== tool.kind)
  )
    return false;
  const text = [
    tool.name,
    tool.author,
    tool.dept,
    tool.kind,
    tool.desc,
    tool.url,
    tool.source,
    tool.url
      ? "山甲医生 你的下一个科研搭子 分析与作图 文献与证据 图稿与汇报 写作与润色"
      : "",
    aliases[tool.dept],
    aliases[tool.kind],
  ]
    .join(" ")
    .toLowerCase();
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
