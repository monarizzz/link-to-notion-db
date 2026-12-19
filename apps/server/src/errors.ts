import type { Hook } from "@hono/zod-openapi";
import type { Context, ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type {
  ClientErrorStatusCode,
  ServerErrorStatusCode,
} from "hono/utils/http-status";
import { z } from "zod";

import type { AppEnv } from "./factory";

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_TIME_RANGE"
  | "LABEL_NOT_FOUND"
  | "LABEL_NAME_CONFLICT"
  | "WORK_RECORD_NOT_FOUND"
  | "ACTIVE_WORK_NOT_FOUND"
  | "UNAUTHORIZED";

/** fields は項目名をキーにして、フォームの各項目にそのまま表示できるようにする */
export type ErrorFields = Record<string, string[]>;

/**
 * status をエラーのステータス（4xx・5xx）に限り、RPC の型でエラーが 200 の body に混ざらないようにする。
 * code は渡した値の型のまま返し、ルートの定義でそのステータスに無い code を返すと型チェックで落ちるようにする
 */
export const errorResponse = <
  S extends ClientErrorStatusCode | ServerErrorStatusCode,
  C extends ErrorCode,
>(
  c: Context,
  status: S,
  code: C,
  message: string,
  fields: ErrorFields = {},
) => c.json({ error: { code, message, fields } }, status);

/**
 * defineHandler のままのルートで使う errorResponse。status を 4xx・5xx 全体の型で返す。
 * defineHandler が投げる検証エラーの 400 は RPC の型に載らないため、こうしないと web から 400 を判定できない。
 * createRoute に書き換えたルートでは errorResponse を使う
 */
export const defineHandlerErrorResponse = (
  c: Context,
  status: ClientErrorStatusCode | ServerErrorStatusCode,
  code: ErrorCode,
  message: string,
  fields: ErrorFields = {},
) => errorResponse(c, status, code, message, fields);

/** ルートの定義の responses に置く、エラーのレスポンス。codes にそのステータスで返す code をすべて並べる */
export const errorContent = <
  const C extends readonly [ErrorCode, ...ErrorCode[]],
>(
  description: string,
  codes: C,
) => ({
  description,
  content: {
    "application/json": {
      schema: z.object({
        error: z.object({
          code: z.enum(codes),
          message: z.string(),
          fields: z.record(z.string(), z.array(z.string())),
        }),
      }),
    },
  },
});

/** accessJwt がすべてのエンドポイントで返す 401。各ルートの responses に展開する */
export const unauthorizedResponses = {
  401: errorContent(
    "`Cf-Access-Jwt-Assertion` が無い・Access の JWT として検証できない",
    ["UNAUTHORIZED"],
  ),
};

/** defineHandler の検証で失敗したときの issue。Zod の issue がそのまま入る */
type ValidationCause = {
  issues: { slot: string; issues: readonly z.core.$ZodIssue[] }[];
};

const isValidationCause = (cause: unknown): cause is ValidationCause =>
  typeof cause === "object" &&
  cause !== null &&
  "issues" in cause &&
  Array.isArray(cause.issues);

/** Zod の issue を項目名ごとにまとめる。余分なキーはそのキー名に付ける */
const toErrorFields = (issues: readonly z.core.$ZodIssue[]): ErrorFields => {
  /* キーはクライアントが決めるので、toString などの継承プロパティと衝突しないようにする */
  const fields: ErrorFields = Object.create(null);
  const add = (key: string, message: string) => {
    (fields[key] ??= []).push(message);
  };
  for (const issue of issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) add(key, issue.message);
    } else if (issue.path.length > 0) {
      add(String(issue.path[0]), issue.message);
    }
  }
  return fields;
};

/** createRoute の request の検証エラーを、ほかのエラーと同じ { error: { code, message, fields } } の形で返す */
export const validationHook: Hook<unknown, AppEnv, string, unknown> = (
  result,
  c,
) => {
  if (!result.success) {
    return errorResponse(
      c,
      400,
      "VALIDATION_ERROR",
      "入力内容に誤りがあります",
      toErrorFields(result.error.issues),
    );
  }
};

/** defineHandler の検証エラーを、ほかのエラーと同じ { error: { code, message, fields } } の形で返す */
export const handleError: ErrorHandler = (err, c) => {
  if (err instanceof HTTPException) {
    if (err.status === 400 && isValidationCause(err.cause)) {
      return errorResponse(
        c,
        400,
        "VALIDATION_ERROR",
        "入力内容に誤りがあります",
        toErrorFields(err.cause.issues.flatMap(({ issues }) => issues)),
      );
    }
    return err.getResponse();
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
};

export const invalidTimeRange = (c: Context) =>
  errorResponse(c, 422, "INVALID_TIME_RANGE", "入力内容に誤りがあります", {
    ended_at: ["終了日時は開始日時より後にしてください"],
  });

export const labelNotFound = (c: Context) =>
  errorResponse(c, 422, "LABEL_NOT_FOUND", "入力内容に誤りがあります", {
    label_id: ["存在しないラベルです"],
  });

/**
 * invalidTimeRange・labelNotFound を defineHandler のままのルートで返すときに、status を 4xx・5xx 全体の型にする。
 * 理由は defineHandlerErrorResponse と同じ
 */
export const asDefineHandlerErrorResponse = (
  response: ReturnType<typeof defineHandlerErrorResponse>,
) => response;
