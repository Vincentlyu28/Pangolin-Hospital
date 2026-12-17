import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { calcs } from "../web/calcs.js";
import { catalog } from "../catalog.mjs";
import { readTool } from "../web/upload.js";
import { zipSync, strToU8 } from "fflate";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("九个示例工具的固定输入、换算方向与边界", () => {
  assert.equal(Object.keys(calcs).length, 9);
  assert.equal(calcs.map.calc(120, 80), "93.3 mmHg");
  assert.match(calcs.map.calc(70, 90), /须大于/);
  assert.equal(
    calcs.egfr.calc(50, "男", 88.4, "μmol/L"),
    calcs.egfr.calc(50, "男", 1, "mg/dL"),
  );
  assert.equal(calcs.bsa.calc(100, 36), "1 m²");
  assert.equal(calcs.bmi.calc(200, 100), "25 kg/m²");
  assert.equal(calcs.glu.calc(180.16, "mg/dL"), "10 mmol/L");
  assert.equal(calcs.temp.calc(37, "℃"), "98.6 ℉");
  assert.equal(calcs.water.calc(1000, 1100), "-100 mL");
  assert.equal(calcs.qt.calc(400, 60, "Bazett"), "400 ms");
  assert.equal(calcs.preg.calc("2024-01-01", 28), "2024-10-07");
});

test("ZIP 校验入口和解压体积", async () => {
  const zip = (name, data) =>
    readTool(new File([zipSync({ [name]: data })], "a.zip"), "zip");
  assert.equal(await zip("demo/index.html", strToU8("demo")), "demo");
  await assert.rejects(zip("example.html", strToU8("test")), /index.html/);
  await assert.rejects(zip("index.html", new Uint8Array(1000001)), /1 MB/);
});
test(
  "发布、跨用户权限、重启持久化、保留反馈升级与下架",
  { timeout: 15000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "ph-"));
    let proc, base;
    const key = randomUUID();
    async function start() {
      proc = spawn(process.execPath, ["server.mjs", "--production"], {
        env: {
          ...process.env,
          PANGOLIN_ADMIN_TOKEN: key,
          PORT: "0",
          DB_PATH: join(dir, "test.db"),
        },
      });
      const [msg] = await once(proc.stdout, "data");
      base =
        "http://127.0.0.1:" + msg.toString().trim().split(" ").at(-1) + "/api/";
    }
    async function stop() {
      if (proc && proc.exitCode === null && proc.signalCode === null) {
        proc.kill();
        await once(proc, "exit");
      }
    }
    t.after(async () => {
      await stop();
      await rm(dir, { recursive: true, force: true });
    });
    await start();
    async function identity() {
      const r = await fetch(base + "tools");
      const cookie = r.headers.get("set-cookie").split(";")[0];
      return async (path = "tools", data, status = 200) => {
        const headers = {
          cookie,
          "content-type": "application/json",
          "x-pangolin": "1",
        };
        const response = await fetch(
          base + path,
          data
            ? { method: "POST", headers, body: JSON.stringify(data) }
            : { headers },
        );
        const json = await response.json();
        assert.equal(response.status, status, JSON.stringify(json));
        return json;
      };
    }
    const owner = await identity(),
      peer = await identity();
    const data = {
      name: "教学",
      dept: "全科",
      author: "作者",
      desc: "示例",
      kind: "教学",
      mode: "html",
      icon: 0,
      body: "<button>示例</button>",
      paid: true,
    };
    await owner(
      "publish",
      { ...data, mode: "link", body: "http://example.com" },
      400,
    );
    async function review(record, type, status = "已通过", expected = 200) {
      const response = await fetch(base + "admin", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-pangolin": "1",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({
          id: record.id,
          type,
          status,
          reason: status === "已退回" ? "缺少资料" : "",
          revision: record.revision ?? record.created,
        }),
      });
      assert.equal(response.status, expected);
    }
    const info = {
      name: "示例",
      hospital: "教学医院",
      title: "住院医师",
      dept: "妇产科",
      focus: "科研教学",
    };
    const doctor = await owner("profile", {
      profile: { ...info, status: "已通过" },
    });
    assert.equal(doctor.status, "待审核");
    assert.equal(await peer("profile", {}), null);
    await owner("admin", {}, 403);
    await review(doctor, "doctor", "已退回");
    assert.equal((await owner("profile", {})).reason, "缺少资料");
    const newer = await owner("profile", { profile: info });
    await review(doctor, "doctor", "已通过", 409);
    await review(newer, "doctor");
    assert.equal((await owner("profile", {})).status, "已通过");
    const { id } = await owner("publish", data);
    const first = (await owner()).find((x) => x.id === id);
    assert.ok(first.mine);
    const upgrade = {
      ...data,
      updateId: id,
      previous: first.created,
      note: "新增计时功能",
      body: "v2",
    };
    await peer("remove", { id }, 403);
    await peer("publish", upgrade, 403);
    assert.equal(
      (await peer()).some((t) => t.id === id),
      false,
    );
    await peer("detail", { id }, 403);
    await review(first, "tool");
    assert.equal(
      (await peer()).some((t) => t.id === id),
      true,
    );
    await peer("feedback", { id, message: "建议" });
    await peer("visit", { id });
    for (const action of ["star", "star", "interest"])
      await peer("react", { id, action, active: true });
    await stop();
    await start();
    await owner("publish", upgrade);
    const latest = (await owner()).find((x) => x.id === id);
    assert.deepEqual(
      [latest.views, latest.stars, latest.week, latest.leads, latest.version],
      [1, 1, 1, 1, 2],
    );
    await peer("detail", { id }, 403);
    await review(latest, "tool");
    const detail = await peer("detail", { id });
    assert.equal(detail.body, "v2");
    assert.equal(detail.feedback[0].message, "建议");
    await owner("remove", { id });
    await peer("detail", { id }, 404);
  },
);

import {
  departments,
  kinds,
  matches,
  allDept,
  allKind,
} from "../web/directory.js";
test("示例分类与发布目录一致，交叉筛选和医学别称检索可组合", () => {
  assert.equal(catalog.length, 15);
  for (const t of catalog) {
    assert.ok(departments.includes(t.dept));
    assert.ok(kinds.includes(t.kind));
  }
  const ids = (...args) =>
    catalog.filter((t) => matches(t, ...args)).map((t) => t.id);
  assert.deepEqual(ids("妇产科", "科研教学", "应有晋有 Richard 文献"), [
    "richard-obgyn",
  ]);
  assert.deepEqual(ids("心血管科", "医学计算"), ["map", "qt"]);
  assert.deepEqual(ids("心血管科", "科研教学"), ["lesson"]);
  assert.deepEqual(ids("心血管科", "科研教学", "心内科 带教"), ["lesson"]);
  assert.deepEqual(ids("心血管科", "量表评估"), []);
  assert.deepEqual(ids(allDept, allKind, "评分"), ["pain"]);
  assert.deepEqual(ids(allDept, allKind, "eGFR"), ["egfr"]);
  assert.deepEqual(ids(allDept, "患者教育"), ["prepare"]);
});
