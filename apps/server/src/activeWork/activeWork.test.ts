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

const startedAt = "2026-12-13T10:00:00+09:00";

/** 新しい id を付けて計測を開始する */
const postStart = (body: object = {}) =>
  postJson({ id: crypto.randomUUID(), started_at: startedAt, ...body });

/** 計測を開始し、計測中の記録の id を返す */
const start = async (body: object = {}) => {
  const res = await postStart(body);
  return ((await res.json()) as { id: string }).id;
};

const activeWork = (id: string) =>
  env.DB.prepare("SELECT label_id, started_at FROM active_work WHERE id = ?")
    .bind(id)
    .first<{
      label_id: string | null;
      started_at: number;
    }>();

const activeWorkCount = async () =>
  (await env.DB.prepare("SELECT COUNT(*) AS count FROM active_work").first<{
    count: number;
  }>())!.count;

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

  it("計測中でなければ 200 で空の配列を返す", async () => {
    const res = await get();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  it("計測中の記録を、開始が新しい順に id・開始時刻・ラベルとともに返す", async () => {
    const insert = env.DB.prepare(
      "INSERT INTO active_work (id, label_id, started_at, created_at) VALUES (?, ?, ?, ?)",
    );
    const earlier = Date.UTC(2026, 11, 13, 1, 0, 0);
    const later = Date.UTC(2026, 11, 13, 2, 0, 0);
    await env.DB.batch([
      insert.bind("active-1", "label-1", earlier, earlier),
      insert.bind("active-2", null, later, later),
    ]);

    const res = await get();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      {
        id: "active-2",
        started_at: "2026-12-13T02:00:00.000Z",
        label: null,
      },
      {
        id: "active-1",
        started_at: "2026-12-13T01:00:00.000Z",
        label: { id: "label-1", name: "開発", color: "#111111" },
      },
    ]);
  });
});

describe("POST /api/active-work", () => {
  describe("計測中の作業が無いとき", () => {
    it("送った id と開始時刻で計測中の記録を作り、ラベルとともに返す", async () => {
      const id = crypto.randomUUID();

      const res = await postJson({
        id,
        started_at: startedAt,
        label_id: "label-1",
      });

      expect(res.status).toBe(201);
      expect(await res.json()).toEqual({
        id,
        started_at: "2026-12-13T01:00:00.000Z",
        label: { id: "label-1", name: "開発", color: "#111111" },
        is_label_not_found: false,
      });
      expect(await activeWork(id)).toEqual({
        label_id: "label-1",
        started_at: Date.UTC(2026, 11, 13, 1, 0, 0),
      });
    });

    it.each([
      ["label_id が無い", {}],
      ["label_id が null", { label_id: null }],
      ["label_id が空文字", { label_id: "" }],
    ])("%sなら、ラベル無しで開始する", async (_, body) => {
      const res = await postStart(body);

      expect(res.status).toBe(201);
      const { id, label, is_label_not_found } = (await res.json()) as {
        id: string;
        label: unknown;
        is_label_not_found: boolean;
      };
      expect(label).toBeNull();
      expect(is_label_not_found).toBe(false);
      expect((await activeWork(id))?.label_id).toBeNull();
    });

    it("存在しないラベルなら、ラベル無しで開始して is_label_not_found を true で返す", async () => {
      const res = await postStart({ label_id: "missing" });

      expect(res.status).toBe(201);
      const { id, label, is_label_not_found } = (await res.json()) as {
        id: string;
        label: unknown;
        is_label_not_found: boolean;
      };
      expect(label).toBeNull();
      expect(is_label_not_found).toBe(true);
      expect((await activeWork(id))?.label_id).toBeNull();
    });
  });

  describe("計測中の作業があるとき", () => {
    it("計測中の記録を残したまま、別の id で新しく開始する", async () => {
      const current = await start({ label_id: "label-1" });

      const res = await postStart({ label_id: "label-2" });

      expect(res.status).toBe(201);
      const { id } = (await res.json()) as { id: string };
      expect(id).not.toBe(current);
      expect((await activeWork(current))?.label_id).toBe("label-1");
      expect((await activeWork(id))?.label_id).toBe("label-2");
    });
  });

  describe("同じ id", () => {
    it("同じリクエストをもう一度送ったら、作らずに 1 回目の記録を 200 で返す", async () => {
      const body = {
        id: crypto.randomUUID(),
        started_at: startedAt,
        label_id: "label-1",
      };
      const first = await postJson(body);

      const second = await postJson(body);

      expect(second.status).toBe(200);
      expect(await second.json()).toEqual(await first.json());
      expect(await activeWorkCount()).toBe(1);
    });

    it("開始時刻が違っていても、上書きせずに 1 回目の記録を 200 で返す", async () => {
      const id = await start();

      const res = await postStart({
        id,
        started_at: "2026-12-13T10:05:00+09:00",
      });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        id,
        started_at: "2026-12-13T01:00:00.000Z",
      });
    });

    it("同時に送っても 1 件だけ作り、201 と 200 を返す", async () => {
      const body = { id: crypto.randomUUID(), started_at: startedAt };

      const responses = await Promise.all([postJson(body), postJson(body)]);

      expect(responses.map(({ status }) => status).sort()).toEqual([200, 201]);
      expect(await activeWorkCount()).toBe(1);
    });

    it("終了した計測の id なら、計測中に戻さずに 409 を返す", async () => {
      const id = await start();
      await env.DB.batch([
        env.DB.prepare(
          "INSERT INTO work_records (id, title, started_at, ended_at, created_at, updated_at) VALUES (?, NULL, 1000, 2000, 2000, 2000)",
        ).bind(id),
        env.DB.prepare("DELETE FROM active_work WHERE id = ?").bind(id),
      ]);

      const res = await postStart({ id });

      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({
        error: { code: "ACTIVE_WORK_ALREADY_FINISHED" },
      });
      expect(await activeWorkCount()).toBe(0);
    });
  });

  describe("ラベルを削除したとき", () => {
    it("計測中の記録のラベルが NULL になる", async () => {
      await env.DB.prepare(
        "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES ('label-deleted', '削除する', '#333333', 3000, 3000)",
      ).run();
      const id = await start({ label_id: "label-deleted" });

      await env.DB.prepare(
        "DELETE FROM labels WHERE id = 'label-deleted'",
      ).run();

      expect((await activeWork(id))?.label_id).toBeNull();
    });
  });

  describe("不正な入力", () => {
    it("指定できない項目があれば 400 を返す", async () => {
      const res = await postStart({ memo: "x" });

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ memo: ["この項目は指定できません"] });
    });

    it("id と started_at が無ければ 400 を返す", async () => {
      const res = await postJson({});

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ id: ["ID は必須です"], started_at: ["開始日時は必須です"] });
    });

    it("id が UUID でなければ 400 を返す", async () => {
      const res = await postStart({ id: "abc" });

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ id: ["ID は UUID で指定してください"] });
    });

    it("ボディが無ければ 400 を返し、開始しない", async () => {
      const res = await app.request(
        "/api/active-work",
        { method: "POST", headers: accessHeaders },
        env,
      );

      expect(res.status).toBe(400);
      expect(await activeWorkCount()).toBe(0);
    });

    it.each([
      ["text/plain", { "Content-Type": "text/plain" }],
      ["指定なし", {}],
    ])(
      "Content-Type が %s でボディがあれば 415 を返し、開始しない",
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

        expect(res.status).toBe(415);
        expect(await activeWorkCount()).toBe(0);
      },
    );

    it("label_id が文字列でなければ 400 を返す", async () => {
      const res = await postStart({ label_id: ["label-1"] });

      expect(res.status).toBe(400);
      expect(
        ((await res.json()) as { error: { fields: unknown } }).error.fields,
      ).toEqual({ label_id: ["ラベル ID は文字列で指定してください"] });
    });
  });
});

describe("DELETE /api/active-work/:id", () => {
  const del = (id: string) =>
    app.request(
      `/api/active-work/${id}`,
      { method: "DELETE", headers: accessHeaders },
      env,
    );

  it("指定した計測中の記録だけを消して 204 を返し、ラベルは残す", async () => {
    const id = await start({ label_id: "label-1" });
    const other = await start({});

    const res = await del(id);

    expect(res.status).toBe(204);
    expect(await activeWork(id)).toBeNull();
    expect(await activeWork(other)).not.toBeNull();
    expect(
      await env.DB.prepare(
        "SELECT id FROM labels WHERE id = 'label-1'",
      ).first(),
    ).toEqual({ id: "label-1" });
  });

  it("計測中の記録が無ければ 404 を返す", async () => {
    const res = await del("missing");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: {
        code: "ACTIVE_WORK_NOT_FOUND",
        message: "計測中の作業がありません",
        fields: {},
      },
    });
  });
});

describe("POST /api/active-work/:id/finish", () => {
  const finish = (id: string, body: unknown) =>
    app.request(
      `/api/active-work/${id}/finish`,
      {
        method: "POST",
        headers: { ...accessHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
      env,
    );

  const workRecord = (id: string) =>
    env.DB.prepare("SELECT id FROM work_records WHERE id = ?").bind(id).first();

  const counts = () =>
    env.DB.prepare("SELECT COUNT(*) AS records FROM work_records").first();

  const validBody = {
    title: "設計",
    started_at: "2026-12-13T10:00:00+09:00",
    ended_at: "2026-12-13T11:00:00+09:00",
    label_id: "label-1",
  };

  it("計測中の記録の id で作業記録を作って 201 で返し、その計測中の記録だけを片付ける", async () => {
    const id = await start({ label_id: "label-1" });
    const other = await start({});

    const res = await finish(id, validBody);

    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      id,
      title: "設計",
      started_at: "2026-12-13T01:00:00.000Z",
      ended_at: "2026-12-13T02:00:00.000Z",
      label: { id: "label-1", name: "開発", color: "#111111" },
      is_label_not_found: false,
    });
    expect(await workRecord(id)).toEqual({ id });
    expect(await activeWork(id)).toBeNull();
    expect(await activeWork(other)).not.toBeNull();
  });

  it("すでに記録した計測をもう一度終了したら、作らずにその作業記録を 200 で返す", async () => {
    const id = await start({ label_id: "label-1" });
    const first = await (await finish(id, validBody)).json();
    const before = await counts();

    const res = await finish(id, { ...validBody, title: "再送" });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(first);
    expect(await counts()).toEqual(before);
  });

  it("計測中の記録も作業記録も無ければ 404 を返し、作業記録を作らない", async () => {
    const before = await counts();

    const res = await finish("missing", validBody);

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
    const id = await start({});

    const res = await finish(id, {
      ...validBody,
      ended_at: validBody.started_at,
    });

    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "INVALID_TIME_RANGE",
    );
    expect(await activeWork(id)).not.toBeNull();
  });

  it("存在しないラベルなら、ラベル無しで作業記録を作って is_label_not_found を true で返す", async () => {
    const id = await start({});

    const res = await finish(id, { ...validBody, label_id: "missing" });

    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      id,
      label: null,
      is_label_not_found: true,
    });
    expect(await workRecord(id)).toEqual({ id });
    expect(await activeWork(id)).toBeNull();
  });

  it("必須項目が無ければ 400 を返す", async () => {
    const id = await start({});

    const res = await finish(id, { title: "設計" });

    expect(res.status).toBe(400);
  });
});
