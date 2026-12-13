import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { accessHeaders } from "../../test/accessJwt";
import app from "../index";

const postJson = (body: unknown) =>
  app.request(
    "/api/active-work",
    {
      method: "POST",
      headers: { ...accessHeaders, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    env,
  );

const activeWork = () =>
  env.DB.prepare("SELECT label_id, started_at FROM active_work").first<{
    label_id: string | null;
    started_at: number;
  }>();

beforeAll(async () => {
  const insert = env.DB.prepare(
    "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
  );
  await env.DB.batch([
    insert.bind("label-1", "開発", "#111111", 1000, 1000),
    insert.bind("label-2", "就活", "#222222", 2000, 2000),
  ]);
});

beforeEach(async () => {
  await env.DB.prepare("DELETE FROM active_work").run();
});

describe("GET /api/active-work", () => {
  const get = () =>
    app.request("/api/active-work", { headers: accessHeaders }, env);

  it("計測中でなければ 200 で null を返す", async () => {
    const res = await get();

    expect(res.status).toBe(200);
    expect(await res.json()).toBeNull();
  });

  it("計測中の記録の開始時刻とラベルを返す", async () => {
    await env.DB.prepare(
      "INSERT INTO active_work (id, label_id, started_at, created_at) VALUES (1, 'label-1', ?, ?)",
    )
      .bind(Date.UTC(2026, 11, 13, 1, 0, 0), Date.UTC(2026, 11, 13, 1, 0, 0))
      .run();

    const res = await get();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      started_at: "2026-12-13T01:00:00.000Z",
      label: { id: "label-1", name: "開発", color: "#111111" },
    });
  });

  it("ラベルが無い計測中の記録は label を null で返す", async () => {
    await env.DB.prepare(
      "INSERT INTO active_work (id, label_id, started_at, created_at) VALUES (1, NULL, ?, ?)",
    )
      .bind(Date.UTC(2026, 11, 13, 1, 0, 0), Date.UTC(2026, 11, 13, 1, 0, 0))
      .run();

    const res = await get();

    expect(await res.json()).toEqual({
      started_at: "2026-12-13T01:00:00.000Z",
      label: null,
    });
  });
});

describe("POST /api/active-work", () => {
  describe("計測中の作業が無いとき", () => {
    it("サーバーの時刻を開始時刻にして計測中の記録を作り、ラベルを返す", async () => {
      const before = Date.now();
      const res = await postJson({ label_id: "label-1" });
      const after = Date.now();

      expect(res.status).toBe(201);
      const body = (await res.json()) as { started_at: string; label: unknown };
      const startedAt = new Date(body.started_at).getTime();
      expect(startedAt).toBeGreaterThanOrEqual(before);
      expect(startedAt).toBeLessThanOrEqual(after);
      expect(body.label).toEqual({
        id: "label-1",
        name: "開発",
        color: "#111111",
      });
      expect(await activeWork()).toEqual({
        label_id: "label-1",
        started_at: startedAt,
      });
    });

    it.each([
      ["空のオブジェクト", {}],
      ["label_id が null", { label_id: null }],
      ["label_id が空文字", { label_id: "" }],
    ])("%sなら、ラベル無しで開始する", async (_, body) => {
      const res = await postJson(body);

      expect(res.status).toBe(201);
      expect(((await res.json()) as { label: unknown }).label).toBeNull();
      expect((await activeWork())?.label_id).toBeNull();
    });

    it("ボディ無しなら、ラベル無しで開始する", async () => {
      const res = await app.request(
        "/api/active-work",
        { method: "POST", headers: accessHeaders },
        env,
      );

      expect(res.status).toBe(201);
      expect(((await res.json()) as { label: unknown }).label).toBeNull();
    });
  });

  describe("計測中の作業があるとき", () => {
    it("409 を返し、計測中の記録を変えない", async () => {
      await postJson({ label_id: "label-1" });
      const current = await activeWork();

      const res = await postJson({ label_id: "label-2" });

      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({
        error: {
          code: "ACTIVE_WORK_CONFLICT",
          message: "すでに計測中の作業があります",
          fields: {},
        },
      });
      expect(await activeWork()).toEqual(current);
    });
  });

  describe("ラベルを削除したとき", () => {
    it("計測中の記録のラベルが NULL になる", async () => {
      await env.DB.prepare(
        "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES ('label-deleted', '削除する', '#333333', 3000, 3000)",
      ).run();
      await postJson({ label_id: "label-deleted" });

      await env.DB.prepare(
        "DELETE FROM labels WHERE id = 'label-deleted'",
      ).run();

      expect((await activeWork())?.label_id).toBeNull();
    });
  });

  describe("不正な入力", () => {
    it("存在しないラベルなら 422 を返し、開始しない", async () => {
      const res = await postJson({ label_id: "missing" });

      expect(res.status).toBe(422);
      expect(await res.json()).toEqual({
        error: {
          code: "LABEL_NOT_FOUND",
          message: "入力内容に誤りがあります",
          fields: { label_id: ["存在しないラベルです"] },
        },
      });
      expect(await activeWork()).toBeNull();
    });

    it("指定できない項目があれば 400 を返す", async () => {
      const res = await postJson({ started_at: "2026-12-13T10:00:00+09:00" });

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ started_at: ["この項目は指定できません"] });
    });

    it.each([
      ["text/plain", { "Content-Type": "text/plain" }],
      ["指定なし", {}],
    ])(
      "Content-Type が %s でボディがあれば 400 を返し、開始しない",
      async (_, contentType) => {
        const res = await app.request(
          "/api/active-work",
          {
            method: "POST",
            headers: { ...accessHeaders, ...contentType },
            body: JSON.stringify({ label_id: "label-1" }),
          },
          env,
        );

        expect(res.status).toBe(400);
        expect(
          ((await res.json()) as { error: { code: string } }).error.code,
        ).toBe("VALIDATION_ERROR");
        expect(await activeWork()).toBeNull();
      },
    );

    it("label_id が文字列でなければ 400 を返す", async () => {
      const res = await postJson({ label_id: ["label-1"] });

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ label_id: ["ラベル ID は文字列で指定してください"] });
    });
  });
});

describe("DELETE /api/active-work", () => {
  const del = () =>
    app.request(
      "/api/active-work",
      { method: "DELETE", headers: accessHeaders },
      env,
    );

  it("計測中の記録を消して 204 を返し、ラベルは残す", async () => {
    await postJson({ label_id: "label-1" });

    const res = await del();

    expect(res.status).toBe(204);
    expect(await activeWork()).toBeNull();
    expect(
      await env.DB.prepare(
        "SELECT id FROM labels WHERE id = 'label-1'",
      ).first(),
    ).toEqual({ id: "label-1" });
  });

  it("計測中でなくても 204 を返す", async () => {
    const res = await del();

    expect(res.status).toBe(204);
  });

  it("片付けたあとは、もう一度開始できる", async () => {
    await postJson({});
    await del();

    const res = await postJson({});

    expect(res.status).toBe(201);
  });
});

describe("POST /api/active-work/finish", () => {
  const finish = (body: unknown) =>
    app.request(
      "/api/active-work/finish",
      {
        method: "POST",
        headers: { ...accessHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
      env,
    );

  const workRecord = (id: string) =>
    env.DB.prepare("SELECT id FROM work_records WHERE id = ?").bind(id).first();

  const validBody = {
    title: "設計",
    started_at: "2026-12-13T10:00:00+09:00",
    ended_at: "2026-12-13T11:00:00+09:00",
    label_ids: ["label-1"],
  };

  it("作業記録を作って 201 で返し、計測中の記録を片付ける", async () => {
    await postJson({ label_id: "label-1" });

    const res = await finish(validBody);

    expect(res.status).toBe(201);
    const body = (await res.json()) as { id: string };
    expect(body).toMatchObject({
      title: "設計",
      started_at: "2026-12-13T01:00:00.000Z",
      ended_at: "2026-12-13T02:00:00.000Z",
      labels: [{ id: "label-1", name: "開発", color: "#111111" }],
    });
    expect(await workRecord(body.id)).toEqual({ id: body.id });
    expect(await activeWork()).toBeNull();
  });

  it("計測中でなければ 404 を返し、作業記録を作らない", async () => {
    const counts = () =>
      env.DB.prepare(
        "SELECT (SELECT COUNT(*) FROM work_records) AS records, (SELECT COUNT(*) FROM work_record_labels) AS labels",
      ).first();
    const before = await counts();

    const res = await finish(validBody);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: {
        code: "ACTIVE_WORK_NOT_FOUND",
        message: "計測中の作業がありません",
        fields: {},
      },
    });
    expect(await counts()).toEqual(before);
  });

  it("開始日時が終了日時以降なら 422 を返し、計測中の記録を残す", async () => {
    await postJson({});

    const res = await finish({
      ...validBody,
      ended_at: validBody.started_at,
    });

    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "INVALID_TIME_RANGE",
    );
    expect(await activeWork()).not.toBeNull();
  });

  it("存在しないラベルなら 422 を返し、計測中の記録を残す", async () => {
    await postJson({});

    const res = await finish({ ...validBody, label_ids: ["missing"] });

    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "LABEL_NOT_FOUND",
    );
    expect(await activeWork()).not.toBeNull();
  });

  it("必須項目が無ければ 400 を返す", async () => {
    const res = await finish({ title: "設計" });

    expect(res.status).toBe(400);
  });
});
