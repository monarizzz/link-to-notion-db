import { errorResponse } from "../../errors";
import { factory } from "../../factory";
import { createLabelSchema, labelIdParamSchema } from "../../schemas/labels";

/** color を省略して作ったラベルの色。design/ui.pen の label-gray */
const DEFAULT_LABEL_COLOR = "#8e8e93";

type LabelRow = {
  id: string;
  name: string;
  color: string;
};

/* 全件取得 */
export const listLabels = factory.defineHandler(async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, name, color FROM labels ORDER BY created_at",
  ).all<LabelRow>();
  return c.json(results, 200);
});

/* ラベル追加 */
export const createLabel = factory.defineHandler({ json: createLabelSchema })(
  async (c, { json }) => {
    const { name, color = DEFAULT_LABEL_COLOR } = json;

    const existing = await c.env.DB.prepare(
      "SELECT id FROM labels WHERE name = ?",
    )
      .bind(name)
      .first();
    if (existing) {
      return errorResponse(
        c,
        409,
        "LABEL_NAME_CONFLICT",
        "入力内容に誤りがあります",
        { name: ["同じ名前のラベルが既にあります"] },
      );
    }

    const id = crypto.randomUUID();
    const now = Date.now();

    await c.env.DB.prepare(
      "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    )
      .bind(id, name, color, now, now)
      .run();

    return c.json(
      {
        id,
        name,
        color,
        created_at: new Date(now).toISOString(),
        updated_at: new Date(now).toISOString(),
      },
      201,
    );
  },
);

/* ラベル削除。付いていた作業記録と計測中の記録からは ON DELETE SET NULL で外れる */
export const deleteLabel = factory.defineHandler({ param: labelIdParamSchema })(
  async (c, { param }) => {
    const { meta } = await c.env.DB.prepare("DELETE FROM labels WHERE id = ?")
      .bind(param.id)
      .run();

    if (meta.changes === 0) {
      return errorResponse(c, 404, "LABEL_NOT_FOUND", "ラベルが見つかりません");
    }

    return c.body(null, 204);
  },
);
