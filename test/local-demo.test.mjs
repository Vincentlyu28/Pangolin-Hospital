import { test } from "node:test";
import assert from "node:assert/strict";
import { demoApi } from "../web/local-demo.js";

test("离线演示在没有浏览器存储时仍支持发布、收藏、反馈、更新和下架", async () => {
  const count = (await demoApi("tools")).length;
  const fields = {
    name: "教学示例",
    mode: "html",
    author: "演示",
    desc: "只供演示",
    body: "<p>示例</p>",
  };
  const { id } = await demoApi("publish", fields);
  await demoApi("react", { id, action: "star", active: true });
  await demoApi("feedback", { id, message: "测试意见" });
  await demoApi("publish", {
    ...fields,
    updateId: id,
    body: "<p>v2</p>",
    note: "更新说明",
  });
  const record = (await demoApi("tools")).find((t) => t.id === id);
  assert.equal(record.stars, 1);
  assert.equal(record.version, 2);
  const detail = await demoApi("detail", { id });
  assert.equal(detail.feedback[0].message, "测试意见");
  assert.equal(detail.body, "<p>v2</p>");
  await demoApi("remove", { id });
  assert.equal((await demoApi("tools")).length, count);
});
