import React, { useState, useRef, useLayoutEffect } from "react";
import {
  ChevronDown,
  Stethoscope,
  Shapes,
  Calculator,
  ListChecks,
  ArrowRightLeft,
  NotebookPen,
  BookOpen,
  GraduationCap,
} from "lucide-react";
import { departments, kinds, allDept, allKind } from "./directory";

const symbols = {
  医学计算: Calculator,
  量表评估: ListChecks,
  单位换算: ArrowRightLeft,
  记录助手: NotebookPen,
  患者教育: BookOpen,
  科研教学: GraduationCap,
};
function Facet({ title, Icon, all, options, value, onChange, items, field }) {
  const [expanded, toggle] = useState(false);
  const strip = useRef(null);
  const choices = [
    ...new Set([all, ...options, ...items.map((t) => t[field]), value]),
  ];
  const counts = new Map();
  for (const item of items)
    counts.set(item[field], (counts.get(item[field]) || 0) + 1);
  useLayoutEffect(() => {
    const node = strip.current;
    const button = node.querySelector("[aria-pressed=true]");
    if (button && !expanded) {
      const offset =
        button.getBoundingClientRect().left - node.getBoundingClientRect().left;
      if (offset < 0 || offset + button.offsetWidth > node.clientWidth)
        node.scrollLeft += offset - 10;
    }
  }, [value, expanded]);
  return (
    <div
      role="group"
      aria-label={title}
      className={"facet" + (expanded ? " expanded" : "")}
    >
      <strong>
        <Icon size={18} />
        {title}
      </strong>
      <div className="choicesStrip" ref={strip}>
        {choices
          .filter((x) => expanded || x === all || x === value || counts.has(x))
          .map((x) => {
            const SymbolIcon = field === "kind" && symbols[x];
            return (
              <button
                type="button"
                key={x}
                aria-pressed={value === x}
                onClick={() => {
                  onChange(x === value ? all : x);
                  toggle(false);
                }}
              >
                {SymbolIcon && <SymbolIcon size={16} />}
                {x === all ? "全部" : x}
                {expanded && (
                  <small>{x === all ? items.length : counts.get(x) || 0}</small>
                )}
              </button>
            );
          })}
      </div>
      <button
        className="expand"
        aria-expanded={expanded}
        aria-label={(expanded ? "收起" : "展开") + title}
        onClick={() => toggle(!expanded)}
      >
        {expanded ? "收起" : "更多"}
        <ChevronDown size={15} />
      </button>
    </div>
  );
}
export default function Directory({ items, dept, kind, setDept, setKind }) {
  return (
    <section className="directory panel" aria-label="工具分类">
      <Facet
        title="临床专科"
        Icon={Stethoscope}
        all={allDept}
        field="dept"
        options={departments}
        value={dept}
        onChange={setDept}
        items={items.filter((t) => kind === allKind || t.kind === kind)}
      />
      <Facet
        title="工具类别"
        Icon={Shapes}
        all={allKind}
        field="kind"
        options={kinds}
        value={kind}
        onChange={setKind}
        items={items.filter((t) => dept === allDept || t.dept === dept)}
      />
    </section>
  );
}
