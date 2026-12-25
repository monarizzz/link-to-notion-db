import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";

import { accessHeaders } from "../../test/accessJwt";
import app from "../index";

const post = (body: string, contentType = "application/json") =>
  app.request(
    "/api/work-records",
    {
      method: "POST",
      headers: { ...accessHeaders, "Content-Type": contentType },
      body,
    },
    env,
  );

const postJson = (body: unknown) => post(JSON.stringify(body));

const validBody = {
  started_at: "2026-10-26T10:00:00+09:00",
  ended_at: "2026-10-26T11:00:00+09:00",
};

/** 作業記録を新しく作るボディ。id は呼ぶたびに変わる */
const newBody = () => ({ id: crypto.randomUUID(), ...validBody });

beforeAll(async () => {
  const createdAt = Date.UTC(2026, 9, 26, 1, 0, 0);
  await env.DB.prepare(
    "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
  )
    .bind("label-1", "開発", "#3b82f6", createdAt, createdAt)
    .run();
});

describe("GET /api/work-records", () => {
  const get = (query: string) =>
    app.request(`/api/work-records${query}`, { headers: accessHeaders }, env);

  /** 日本時間の日時をエポックミリ秒にする */
  const jst = (dateTime: string) => new Date(`${dateTime}+09:00`).getTime();

  const from = jst("2030-01-10T00:00");
  const to = jst("2030-01-11T00:00");

  beforeAll(async () => {
    const records = [
      ["range-inside", "2030-01-10T10:00", "2030-01-10T11:00"],
      ["range-cross-from", "2030-01-09T23:00", "2030-01-10T01:00"],
      ["range-cross-to", "2030-01-10T23:00", "2030-01-11T01:00"],
      ["range-cover", "2030-01-09T12:00", "2030-01-11T12:00"],
      ["range-end-at-from", "2030-01-09T22:00", "2030-01-10T00:00"],
      ["range-start-at-to", "2030-01-11T00:00", "2030-01-11T01:00"],
    ] as const;
    const createdAt = Date.UTC(2026, 9, 26, 1, 0, 0);

    await env.DB.batch([
      ...records.map(([id, startedAt, endedAt]) =>
        env.DB.prepare(
          "INSERT INTO work_records (id, title, started_at, ended_at, created_at, updated_at) VALUES (?, NULL, ?, ?, ?, ?)",
        ).bind(id, jst(startedAt), jst(endedAt), createdAt, createdAt),
      ),
      env.DB.prepare("UPDATE work_records SET label_id = ? WHERE id = ?").bind(
        "label-1",
        "range-inside",
      ),
    ]);
  });

  describe("正常なクエリ", () => {
    it("範囲と重なる作業記録を started_at の降順で返す", async () => {
      const res = await get(`?from=${from}&to=${to}`);

      expect(res.status).toBe(200);
      const body = (await res.json()) as { id: string }[];
      expect(body.map(({ id }) => id)).toEqual([
        "range-cross-to",
        "range-inside",
        "range-cross-from",
        "range-cover",
      ]);
    });

    it("ちょうど from に終わる記録と、ちょうど to に始まる記録は返さない", async () => {
      const res = await get(`?from=${from}&to=${to}`);

      const body = (await res.json()) as { id: string }[];
      expect(body.map(({ id }) => id)).not.toContain("range-end-at-from");
      expect(body.map(({ id }) => id)).not.toContain("range-start-at-to");
    });

    it("各記録に付いたラベルを含め、無ければ null にする", async () => {
      const res = await get(`?from=${from}&to=${to}`);

      expect(await res.json()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: "range-inside",
            label: { id: "label-1", name: "開発", color: "#3b82f6" },
          }),
          expect.objectContaining({ id: "range-cross-to", label: null }),
        ]),
      );
    });

    it("余分なクエリは無視する", async () => {
      const res = await get(`?from=${from}&to=${to}&_=1`);

      expect(res.status).toBe(200);
    });
  });

  it("from と to が無ければ 400 を返す", async () => {
    const res = await get("");

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "入力内容に誤りがあります",
        fields: {
          from: ["範囲の始まりは必須です"],
          to: ["範囲の終わりは必須です"],
        },
      },
    });
  });

  it.each(["-1", "1.5", "1e12", "0x10", "abc", ""])(
    "from が %s なら 400 を返す",
    async (value) => {
      const res = await get(`?from=${value}&to=${to}`);

      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({
        error: {
          code: "VALIDATION_ERROR",
          fields: {
            from: [
              "範囲の始まりは 0 以上の整数（エポックミリ秒）で指定してください",
            ],
          },
        },
      });
    },
  );

  it("Number.MAX_SAFE_INTEGER を超えれば 400 を返す", async () => {
    const res = await get(`?from=${from}&to=9007199254740992`);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        fields: { to: ["範囲の終わりが大きすぎます"] },
      },
    });
  });

  it("同じパラメータが複数あれば 400 を返す", async () => {
    const res = await get(`?from=${from}&from=${from}&to=${to}`);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        fields: { from: ["範囲の始まりは1つだけ指定してください"] },
      },
    });
  });

  it.each([
    ["from と to が同じ", to],
    ["from が to より後", to + 1],
  ])("%s なら 422 を返す", async (_, value) => {
    const res = await get(`?from=${value}&to=${to}`);

    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({
      error: {
        code: "INVALID_TIME_RANGE",
        message: "入力内容に誤りがあります",
        fields: { to: ["範囲の終わりは範囲の始まりより後にしてください"] },
      },
    });
  });
});

describe("POST /api/work-records", () => {
  describe("正常なボディ", () => {
    it("作業記録を作成して 201 を返す", async () => {
      const res = await postJson({
        ...newBody(),
        title: "実装",
        label_id: "label-1",
      });

      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({
        title: "実装",
        started_at: "2026-10-26T01:00:00.000Z",
        ended_at: "2026-10-26T02:00:00.000Z",
        label: { id: "label-1", name: "開発", color: "#3b82f6" },
        is_label_not_found: false,
      });
    });

    it("title の空文字を null にする", async () => {
      const res = await postJson({ ...newBody(), title: "" });

      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({ title: null });
    });

    it.each([undefined, null, ""])(
      "label_id が %j ならラベルを付けない",
      async (labelId) => {
        const res = await postJson({ ...newBody(), label_id: labelId });

        expect(res.status).toBe(201);
        expect(await res.json()).toMatchObject({
          label: null,
          is_label_not_found: false,
        });
      },
    );

    it("存在しない label_id なら、ラベル無しで作成して is_label_not_found を true で返す", async () => {
      const res = await postJson({ ...newBody(), label_id: "missing" });

      expect(res.status).toBe(201);
      const body = (await res.json()) as { id: string };
      expect(body).toMatchObject({ label: null, is_label_not_found: true });
      expect(
        await env.DB.prepare("SELECT label_id FROM work_records WHERE id = ?")
          .bind(body.id)
          .first(),
      ).toEqual({ label_id: null });
    });

    it("タイムゾーンが無い日時を日本時間として扱う", async () => {
      const res = await postJson({
        id: crypto.randomUUID(),
        started_at: "2026-10-26T10:00",
        ended_at: "2026-10-26T11:00:00",
      });

      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({
        started_at: "2026-10-26T01:00:00.000Z",
        ended_at: "2026-10-26T02:00:00.000Z",
      });
    });
  });

  describe("同じ id", () => {
    const countRecords = (id: string) =>
      env.DB.prepare("SELECT COUNT(*) AS count FROM work_records WHERE id = ?")
        .bind(id)
        .first("count");

    it("送った id で作業記録を作る", async () => {
      const body = newBody();

      const res = await postJson(body);

      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({ id: body.id });
    });

    it("同じリクエストをもう一度送ったら、作らずに 1 回目の作業記録を 200 で返す", async () => {
      const body = { ...newBody(), title: "実装", label_id: "label-1" };
      const first = await postJson(body);

      const second = await postJson(body);

      expect(second.status).toBe(200);
      expect(await second.json()).toEqual(await first.json());
      expect(await countRecords(body.id)).toBe(1);
    });

    it("内容が違っていても、上書きせずに 1 回目の作業記録を 200 で返す", async () => {
      const body = { ...newBody(), title: "実装" };
      await postJson(body);

      const res = await postJson({ ...body, title: "レビュー" });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ id: body.id, title: "実装" });
    });

    it("同時に送っても 1 件だけ作り、201 と 200 を返す", async () => {
      const body = newBody();

      const responses = await Promise.all([postJson(body), postJson(body)]);

      expect(responses.map(({ status }) => status).sort()).toEqual([200, 201]);
      expect(await countRecords(body.id)).toBe(1);
    });
  });

  it.each([
    ["無い", undefined, "ID は必須です"],
    ["UUID でない", "abc", "ID は UUID で指定してください"],
  ])("id が%sなら 400 を返す", async (_, id, message) => {
    const res = await postJson({ ...validBody, id });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR", fields: { id: [message] } },
    });
  });

  it.each([
    ["text/plain", { "Content-Type": "text/plain" }],
    ["無し", {}],
  ])("Content-Type が %s でボディがあれば 415 を返す", async (_, headers) => {
    const res = await app.request(
      "/api/work-records",
      {
        method: "POST",
        headers: { ...accessHeaders, ...headers },
        body: JSON.stringify(newBody()),
      },
      env,
    );

    expect(res.status).toBe(415);
  });

  it("JSON として読めなければ Hono 標準のテキストで 400 を返す", async () => {
    const res = await post("{");

    expect(res.status).toBe(400);
    expect(await res.text()).toBe("Malformed JSON in request body");
  });

  it("型が違う項目があれば 400 を返す", async () => {
    const res = await postJson({ ...newBody(), title: 1 });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "入力内容に誤りがあります",
        fields: { title: ["タイトルは文字列で指定してください"] },
      },
    });
  });

  it("余分なキーがあれば 400 を返す", async () => {
    const res = await postJson({ ...newBody(), memo: "x" });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        fields: { memo: ["この項目は指定できません"] },
      },
    });
  });

  it.each(["toString", "constructor", "__proto__"])(
    "余分なキーが %s でも 400 を返す",
    async (key) => {
      const res = await post(
        JSON.stringify(newBody()).replace(/}$/, `,"${key}":"x"}`),
      );

      expect(res.status).toBe(400);
      const body = (await res.json()) as {
        error: { fields: Record<string, unknown> };
      };
      expect(
        Object.getOwnPropertyDescriptor(body.error.fields, key)?.value,
      ).toEqual(["この項目は指定できません"]);
    },
  );

  it("started_at が ended_at 以降なら 422 を返す", async () => {
    const res = await postJson({
      id: crypto.randomUUID(),
      started_at: validBody.ended_at,
      ended_at: validBody.started_at,
    });

    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({
      error: {
        code: "INVALID_TIME_RANGE",
        message: "入力内容に誤りがあります",
        fields: { ended_at: ["終了日時は開始日時より後にしてください"] },
      },
    });
  });
});

describe("PATCH /api/work-records/:id", () => {
  const patch = (id: string, body: string) =>
    app.request(
      `/api/work-records/${id}`,
      {
        method: "PATCH",
        headers: { ...accessHeaders, "Content-Type": "application/json" },
        body,
      },
      env,
    );

  const patchJson = (id: string, body: unknown) =>
    patch(id, JSON.stringify(body));

  /** 更新の対象にする作業記録を作る */
  const create = async () =>
    (await (
      await postJson({ ...newBody(), title: "実装", label_id: "label-1" })
    ).json()) as { id: string; created_at: string; updated_at: string };

  describe("正常なボディ", () => {
    it("送った項目を更新して 200 を返す", async () => {
      const { id } = await create();

      const res = await patchJson(id, {
        title: "レビュー",
        started_at: "2026-10-26T09:00:00+09:00",
        ended_at: "2026-10-26T12:00:00+09:00",
        label_id: null,
      });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        id,
        title: "レビュー",
        started_at: "2026-10-26T00:00:00.000Z",
        ended_at: "2026-10-26T03:00:00.000Z",
        label: null,
        is_label_not_found: false,
      });
    });

    it("省略した項目は変更しない", async () => {
      const { id } = await create();

      const res = await patchJson(id, {
        ended_at: "2026-10-26T12:00:00+09:00",
      });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        title: "実装",
        started_at: "2026-10-26T01:00:00.000Z",
        ended_at: "2026-10-26T03:00:00.000Z",
        label: { id: "label-1" },
      });
    });

    it("更新した内容を保存する", async () => {
      const { id } = await create();

      await patchJson(id, { title: "レビュー", label_id: null });

      const res = await app.request(
        `/api/work-records?from=${Date.UTC(2026, 9, 26)}&to=${Date.UTC(2026, 9, 27)}`,
        { headers: accessHeaders },
        env,
      );
      const records = (await res.json()) as {
        id: string;
        title: string;
        label: unknown;
      }[];
      expect(records.find((record) => record.id === id)).toMatchObject({
        title: "レビュー",
        label: null,
      });
    });

    it("updated_at だけを新しくし、created_at は変えない", async () => {
      const { id, created_at, updated_at } = await create();

      const res = await patchJson(id, { title: "レビュー" });

      const body = (await res.json()) as {
        created_at: string;
        updated_at: string;
      };
      expect(body.created_at).toBe(created_at);
      expect(Date.parse(body.updated_at)).toBeGreaterThanOrEqual(
        Date.parse(updated_at),
      );
    });

    it.each([null, ""])("title が %j なら null にする", async (title) => {
      const { id } = await create();

      const res = await patchJson(id, { title });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ title: null });
    });

    it.each([null, ""])("label_id が %j ならラベルを外す", async (labelId) => {
      const { id } = await create();

      const res = await patchJson(id, { label_id: labelId });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        label: null,
        is_label_not_found: false,
      });
    });

    it("存在しない label_id なら、ラベルだけ今のまま残してほかの項目を更新し、is_label_not_found を true で返す", async () => {
      const { id } = await create();

      const res = await patchJson(id, {
        title: "レビュー",
        label_id: "missing",
      });

      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({
        title: "レビュー",
        label: { id: "label-1" },
        is_label_not_found: true,
      });
      expect(
        await env.DB.prepare(
          "SELECT title, label_id FROM work_records WHERE id = ?",
        )
          .bind(id)
          .first(),
      ).toEqual({ title: "レビュー", label_id: "label-1" });
    });
  });

  it.each([
    ["text/plain", { "Content-Type": "text/plain" }],
    ["無し", {}],
  ])("Content-Type が %s でボディがあれば 415 を返す", async (_, headers) => {
    const { id } = await create();

    const res = await app.request(
      `/api/work-records/${id}`,
      {
        method: "PATCH",
        headers: { ...accessHeaders, ...headers },
        body: JSON.stringify({ title: "レビュー" }),
      },
      env,
    );

    expect(res.status).toBe(415);
  });

  it("存在しない id なら 404 を返す", async () => {
    const res = await patchJson("missing", { title: "レビュー" });

    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({
      error: { code: "WORK_RECORD_NOT_FOUND" },
    });
  });

  it("型が違う項目があれば 400 を返す", async () => {
    const { id } = await create();

    const res = await patchJson(id, { started_at: null });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        fields: { started_at: [expect.any(String)] },
      },
    });
  });

  it("余分なキーがあれば 400 を返す", async () => {
    const { id } = await create();

    const res = await patchJson(id, { memo: "x" });

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        fields: { memo: ["この項目は指定できません"] },
      },
    });
  });

  it("保存済みの終了日時以降の開始日時だけを送れば 422 を返す", async () => {
    const { id } = await create();

    const res = await patchJson(id, {
      started_at: "2026-10-26T11:00:00+09:00",
    });

    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({
      error: { code: "INVALID_TIME_RANGE" },
    });
  });
});

describe("DELETE /api/work-records/:id", () => {
  const del = (id: string) =>
    app.request(
      `/api/work-records/${id}`,
      { method: "DELETE", headers: accessHeaders },
      env,
    );

  it("作業記録を削除して 204 を返す", async () => {
    const { id } = (await (
      await postJson({ ...newBody(), label_id: "label-1" })
    ).json()) as { id: string };

    const res = await del(id);

    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
    expect(
      await env.DB.prepare("SELECT id FROM work_records WHERE id = ?")
        .bind(id)
        .first(),
    ).toBeNull();
  });

  it("存在しない id なら 404 を返す", async () => {
    const res = await del("missing");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: {
        code: "WORK_RECORD_NOT_FOUND",
        message: "作業記録が見つかりません",
        fields: {},
      },
    });
  });
});

describe("ラベルを削除したとき", () => {
  it("付いていた作業記録のラベルが NULL になり、記録は残る", async () => {
    await env.DB.prepare(
      "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES ('label-deleted', '削除する', '#333333', 3000, 3000)",
    ).run();
    const { id } = (await (
      await postJson({ ...newBody(), label_id: "label-deleted" })
    ).json()) as { id: string };

    await env.DB.prepare("DELETE FROM labels WHERE id = 'label-deleted'").run();

    expect(
      await env.DB.prepare("SELECT id, label_id FROM work_records WHERE id = ?")
        .bind(id)
        .first(),
    ).toEqual({ id, label_id: null });
  });
});
