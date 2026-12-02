/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

import proxy from "@/proxy";

// proxy.ts reads the session cookie through next/headers, which only works inside a real
// request. Each test sets the cookie it wants here.
let mockToken: string | undefined;
jest.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "token" && mockToken ? { value: mockToken } : undefined),
  }),
}));

function makeToken(claims: Record<string, unknown>): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${encode({ alg: "HS256" })}.${encode({ exp, ...claims })}.signature`;
}

const TOKENS = {
  member: makeToken({ registered: true }),
  unregistered: makeToken({ registered: false }),
  officer: makeToken({ registered: true, officer: true }),
  admin: makeToken({ registered: true, admin: true }),
  expired: `${Buffer.from("{}").toString("base64url")}.${Buffer.from(JSON.stringify({ exp: 1, registered: true, admin: true })).toString("base64url")}.sig`,
};

// Returns where the proxy sends the request: a pathname for redirects, or "next" to let it through.
async function visit(path: string, token?: string): Promise<string> {
  mockToken = token;
  const response = await proxy(new NextRequest(`http://localhost:8000${path}`));
  const location = response.headers.get("location");
  return location ? new URL(location).pathname : "next";
}

describe("route guard (proxy.ts)", () => {
  test.each([
    ["/home"],
    ["/events"],
    ["/profile"],
    ["/internship"],
    ["/controlpanel"],
  ])("sends a signed-out visitor from %s to /login", async (path) => {
    expect(await visit(path)).toBe("/login");
  });

  test("treats an expired token as signed out, even with admin claims", async () => {
    expect(await visit("/controlpanel", TOKENS.expired)).toBe("/login");
  });

  test("sends a signed-in but unregistered user to /register", async () => {
    expect(await visit("/home", TOKENS.unregistered)).toBe("/register");
    expect(await visit("/controlpanel", TOKENS.unregistered)).toBe("/register");
  });

  test("lets an unregistered user finish registering", async () => {
    expect(await visit("/register", TOKENS.unregistered)).toBe("next");
  });

  test("sends a signed-out visitor from /register to /login", async () => {
    expect(await visit("/register")).toBe("/login");
  });

  test("lets a registered member into member pages", async () => {
    expect(await visit("/home", TOKENS.member)).toBe("next");
    expect(await visit("/internship", TOKENS.member)).toBe("next");
  });

  test("keeps a regular member out of the control panel", async () => {
    expect(await visit("/controlpanel", TOKENS.member)).toBe("/home");
  });

  test.each([
    ["officer", TOKENS.officer],
    ["admin", TOKENS.admin],
  ])("lets an %s into the control panel", async (_role, token) => {
    expect(await visit("/controlpanel", token)).toBe("next");
  });

  test("sends signed-in users away from /login and finished registration", async () => {
    expect(await visit("/login", TOKENS.member)).toBe("/home");
    expect(await visit("/register", TOKENS.member)).toBe("/home");
  });
});
