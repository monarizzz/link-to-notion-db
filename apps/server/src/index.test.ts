import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

import app from "./index";
import { accessHeaders } from "../test/accessJwt";

describe("GET /api/login", () => {
  it("Access の JWT があれば / へリダイレクトする", async () => {
    const res = await app.request(
      "/api/login",
      { headers: accessHeaders },
      env,
    );

    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe("/");
  });

  it("Access の JWT が無ければ 401 を返す", async () => {
    const res = await app.request("/api/login", {}, env);

    expect(res.status).toBe(401);
  });
});
