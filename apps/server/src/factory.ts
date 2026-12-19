import {
  OpenAPIHono,
  type RouteConfig,
  type RouteConfigToTypedResponse,
  type RouteHandler,
} from "@hono/zod-openapi";
import type { TypedResponse } from "hono";
import type { StatusCode } from "hono/utils/http-status";

import { validationHook } from "./errors";

export type AppEnv = { Bindings: CloudflareBindings };

/** createRoute で定義したルートを持つルーター。検証エラーは validationHook で返す */
export const createRouter = () =>
  new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

/** c.json・c.body の戻り値と同じく Response と合わせ、content の無いレスポンス（format が string のまま）は c.body(null, status) の型にする */
type AsContextResponse<T> =
  T extends TypedResponse<unknown, infer S extends StatusCode, infer F>
    ? Response & (string extends F ? TypedResponse<null, S, "body"> : T)
    : never;

/**
 * createRoute で定義したルートのハンドラ。
 * @hono/zod-openapi の RouteHandler は、204 のように content の無いレスポンスが 1 つでもあると、どの Response を返しても通る。
 * 戻り値を定義にあるレスポンスに限り、定義に無いステータス・code を返すと型チェックで落ちるようにする
 */
export type AppRouteHandler<R extends RouteConfig> = (
  ...args: Parameters<RouteHandler<R, AppEnv>>
) => Promise<AsContextResponse<RouteConfigToTypedResponse<R>>>;
