export const team = ["林医生", "方医生", "齐医生", "乔医生"];
export const weekdays = [
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
  "周日",
];
// Search a single week of night shifts. Minimize workload variance subject to hard constraints.
export function arrange(blocked, limit) {
  const loads = team.map(() => 0),
    plan = [];
  let best = null,
    score = Infinity;
  function search(day) {
    if (day === 7) {
      const cost = loads.reduce((sum, n) => sum + n * n, 0);
      if (cost < score) {
        best = plan.slice();
        score = cost;
      }
      return;
    }
    for (let i = 0; i < team.length; i++) {
      if (
        blocked.includes(day * 4 + i) ||
        plan[day - 1] === i ||
        loads[i] >= limit
      )
        continue;
      plan[day] = i;
      loads[i]++;
      search(day + 1);
      loads[i]--;
    }
  }
  search(0);
  return best;
}
export function warnings(plan, blocked, limit) {
  const problems = [];
  plan.forEach((staff, d) => {
    if (blocked.includes(d * 4 + staff))
      problems.push(weekdays[d] + team[staff] + "不可排班");
    if (staff === plan[d - 1])
      problems.push(weekdays[d] + team[staff] + "连续值班");
  });
  team.forEach((name, i) => {
    if (plan.filter((n) => n === i).length > limit)
      problems.push(name + "超过每周上限");
  });
  return problems;
}
export const cases = Array.from({ length: 12 }, (_, i) => ({
  code: "DEMO-" + (101 + i),
  due: (i % 4) - 1,
  status: i === 11 ? "已完成" : "待联系",
  attempts: 0,
}));
export function bucket(row, day) {
  return row.status === "已完成"
    ? "已完成"
    : row.due < day
      ? "已逾期"
      : row.due === day
        ? "今日"
        : "待跟进";
}
export function transition(row, action, day) {
  if (action === "撤销完成")
    return {
      ...row,
      status: "待联系",
      attempts: Math.max(0, row.attempts - 1),
    };
  return {
    ...row,
    status: action,
    due: action === "已完成" ? row.due : day + (action === "未接通" ? 1 : 2),
    attempts: row.attempts + 1,
  };
}
