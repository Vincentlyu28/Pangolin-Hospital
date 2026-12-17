import { test } from "node:test";
import assert from "node:assert/strict";
import {
  arrange,
  warnings,
  cases,
  bucket,
  transition,
} from "../web/workflows.js";
import { demoApi } from "../web/local-demo.js";
test("排班遵守休息、上限和连续班约束，遇到不可行条件返回空", () => {
  const off = [0, 6, 13, 23];
  const plan = arrange(off, 2);
  assert.equal(plan.length, 7);
  assert.deepEqual(warnings(plan, off, 2), []);
  assert.equal(arrange([0, 1, 2, 3], 2), null);
  assert.equal(arrange([], 1), null);
  assert.match(warnings([0, 0, 0, 1, 2, 3, 0], off, 2).join(), /连续值班/);
});
test("未接通、预约和完成任务跨日分组", () => {
  const retry = transition(cases[0], "未接通", 0);
  assert.equal(bucket(retry, 0), "待跟进");
  assert.equal(bucket(retry, 1), "今日");
  assert.equal(bucket(retry, 2), "已逾期");
  const scheduled = transition(retry, "已预约", 2);
  assert.equal(bucket(scheduled, 4), "今日");
  assert.equal(bucket(transition(scheduled, "已完成", 4), 5), "已完成");
});
test("本地投稿待审核，通过后提交新版本需重审", async () => {
  const entry = {
    name: "排班",
    author: "医生",
    desc: "模拟工具",
    body: "<p>排班</p>",
    mode: "html",
  };
  const { id } = await demoApi("publish", entry);
  const get = async () => (await demoApi("tools")).find((t) => t.id === id);
  assert.equal((await get()).status, "待审核");
  await demoApi("review", { id, status: "已通过" });
  assert.equal((await get()).status, "已通过");
  await demoApi("publish", { ...entry, updateId: id, note: "升级" });
  assert.equal((await get()).status, "待审核");
});
