import { z } from "zod";

/** パスの id。形式は確かめず、形式の違う id も存在しない id と同じく扱う */
export const idParamSchema = z.object({ id: z.string() });
