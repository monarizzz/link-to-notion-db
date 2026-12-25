import { errorResponse } from "../errors";
import type { AppRouteHandler } from "../factory";
import type {
  createLabelRoute,
  deleteLabelRoute,
  listLabelsRoute,
} from "./labels.routes";

/** color を省略して作ったラベルの色。design/app.pen の label-gray */
const DEFAULT_LABEL_COLOR = "#8e8e93";

type LabelRow = {
  id: string;
  name: string;
  color: string;
};

/* 全件取得 */
export const listLabels: AppRouteHandler<typeof listLabelsRoute> = async (
  c,
) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, name, color FROM labels ORDER BY created_at",
  ).all<LabelRow>();
  return c.json(results, 200);
};

/* ラベル追加。同じ id のラベルがあれば再送なので、作らずにそのラベルを返す */
export const createLabel: AppRouteHandler<typeof createLabelRoute> = async (
  c,
) => {
  const { id, name, color = DEFAULT_LABEL_COLOR } = c.req.valid("json");
  const now = Date.now();

  /* 先に同じ id・名前を探すと、探してから作るまでの間に別のリクエストが割り込めるので、主キーと UNIQUE 制約で判定する。
     間に削除されても結果がずれないよう、作成と取得を 1 つのトランザクションで行う */
  const [inserted, selected] = await c.env.DB.batch<
    LabelRow & { created_at: number; updated_at: number }
  >([
    c.env.DB.prepare(
      "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
    ).bind(id, name, color, now, now),
    c.env.DB.prepare(
      "SELECT id, name, color, created_at, updated_at FROM labels WHERE id = ?",
    ).bind(id),
  ]);

  /* 作れず、同じ id のラベルも無ければ、名前が重なっている */
  const label = selected.results.at(0);
  if (!label) {
    return errorResponse(
      c,
      409,
      "LABEL_NAME_CONFLICT",
      "入力内容に誤りがあります",
      { name: ["同じ名前のラベルが既にあります"] },
    );
  }

  return c.json(
    {
      ...label,
      created_at: new Date(label.created_at).toISOString(),
      updated_at: new Date(label.updated_at).toISOString(),
    },
    inserted.meta.changes === 0 ? 200 : 201,
  );
};

/* ラベル削除。付いていた作業記録と計測中の記録からは ON DELETE SET NULL で外れる */
export const deleteLabel: AppRouteHandler<typeof deleteLabelRoute> = async (
  c,
) => {
  const { meta } = await c.env.DB.prepare("DELETE FROM labels WHERE id = ?")
    .bind(c.req.valid("param").id)
    .run();

  if (meta.changes === 0) {
    return errorResponse(c, 404, "LABEL_NOT_FOUND", "ラベルが見つかりません");
  }

  return c.body(null, 204);
};
