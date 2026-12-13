import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { accessHeaders } from "../../test/accessJwt";
import app from "../index";

const post = (body: string) =>
  app.request(
    "/api/active-work",
    {
      method: "POST",
      headers: { ...accessHeaders, "Content-Type": "application/json" },
      body,
    },
    env,
  );

const postJson = (body: unknown) => post(JSON.stringify(body));

/** ラベルに紐付いた計測中の記録の id */
const activeWorkIdOf = async (labelId: string) =>
  (
    await env.DB.prepare("SELECT active_work_id FROM labels WHERE id = ?")
      .bind(labelId)
      .first<{ active_work_id: number | null }>()
  )?.active_work_id;

beforeAll(async () => {
  const insert = env.DB.prepare(
    "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
  );
  await env.DB.batch([
    insert.bind("label-later", "後に作成", "#222222", 2000, 2000),
    insert.bind("label-earlier", "先に作成", "#111111", 1000, 1000),
    insert.bind("label-unused", "選ばない", "#333333", 3000, 3000),
  ]);
});

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM active_work").run();
});

describe("POST /api/active-work", () => {
  describe("計測中の作業が無いとき", () => {
    it("サーバーの時刻を開始時刻にして、選んだラベルを作成順に返す", async () => {
      const before = Date.now();
      const res = await postJson({
        label_ids: ["label-later", "label-earlier"],
      });
      const after = Date.now();

      expect(res.status).toBe(201);
      const body = (await res.json()) as {
        started_at: string;
        labels: unknown[];
      };
      const startedAt = new Date(body.started_at).getTime();
      expect(startedAt).toBeGreaterThanOrEqual(before);
      expect(startedAt).toBeLessThanOrEqual(after);
      expect(body.labels).toEqual([
        { id: "label-earlier", name: "先に作成", color: "#111111" },
        { id: "label-later", name: "後に作成", color: "#222222" },
      ]);
    });

    it("選んだラベルだけを計測中の記録に紐付ける", async () => {
      await postJson({ label_ids: ["label-earlier"] });

      expect(await activeWorkIdOf("label-earlier")).toBe(1);
      expect(await activeWorkIdOf("label-unused")).toBeNull();
    });

    it("ボディが空のオブジェクトなら、ラベル無しで開始する", async () => {
      const res = await postJson({});

      expect(res.status).toBe(201);
      expect(((await res.json()) as { labels: unknown[] }).labels).toEqual([]);
    });

    it("label_ids が null なら、ラベル無しで開始する", async () => {
      const res = await postJson({ label_ids: null });

      expect(res.status).toBe(201);
      expect(((await res.json()) as { labels: unknown[] }).labels).toEqual([]);
    });
  });

  describe("計測中の作業があるとき", () => {
    it("409 を返し、計測中の記録とラベルの紐付けを変えない", async () => {
      await postJson({ label_ids: ["label-earlier"] });
      const { started_at } = (await env.DB.prepare(
        "SELECT started_at FROM active_work",
      ).first<{ started_at: number }>())!;

      const res = await postJson({ label_ids: ["label-unused"] });

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({
        error: {
          code: "ACTIVE_WORK_CONFLICT",
          message: "すでに計測中の作業があります",
          fields: {},
        },
      });
      expect(
        await env.DB.prepare("SELECT started_at FROM active_work").first(),
      ).toEqual({ started_at });
      expect(await activeWorkIdOf("label-unused")).toBeNull();
    });
  });

  describe("計測中の記録を消したとき", () => {
    it("ラベルの紐付けが NULL に戻る", async () => {
      await postJson({ label_ids: ["label-earlier"] });

      await env.DB.prepare("DELETE FROM active_work").run();

      expect(await activeWorkIdOf("label-earlier")).toBeNull();
    });
  });

  describe("不正な入力", () => {
    it("存在しないラベルが含まれていたら 422 を返し、開始しない", async () => {
      const res = await postJson({ label_ids: ["label-earlier", "missing"] });

      expect(res.status).toBe(422);
      expect(await res.json()).toEqual({
        error: {
          code: "LABEL_NOT_FOUND",
          message: "入力内容に誤りがあります",
          fields: { label_ids: ["存在しないラベルが含まれています"] },
        },
      });
      expect(
        await env.DB.prepare("SELECT id FROM active_work").first(),
      ).toBeNull();
    });

    it("指定できない項目があれば 400 を返す", async () => {
      const res = await postJson({ started_at: "2026-12-13T10:00:00+09:00" });

      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: {
          code: "VALIDATION_ERROR",
          message: "入力内容に誤りがあります",
          fields: { started_at: ["この項目は指定できません"] },
        },
      });
    });

    it("label_ids が配列でなければ 400 を返す", async () => {
      const res = await postJson({ label_ids: "label-earlier" });

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ label_ids: ["ラベル ID は配列で指定してください"] });
    });
  });
});
