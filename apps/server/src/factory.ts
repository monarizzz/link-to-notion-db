import { createFactory } from "hono/factory";

export type AppEnv = { Bindings: CloudflareBindings };

/** ハンドラを routes/<リソース>/handlers.ts に切り出しても Env の型が付くよう、Env をここで一度だけ指定する */
export const factory = createFactory<AppEnv>();
