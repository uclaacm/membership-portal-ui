/**
 * @jest-environment node
 */
import {
  isAuthenticated,
  isTokenAdmin,
  isTokenOfficer,
  isTokenRegistered,
  tokenExpiresAt,
} from "@/lib/token";

// The UI never verifies the signature (the backend does), so a fake one is fine here.
function makeToken(claims: Record<string, unknown>): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.signature`;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

describe("isAuthenticated", () => {
  test("accepts a token that has not expired", () => {
    expect(isAuthenticated(makeToken({ exp: nowSeconds() + 3600 }))).toBe(true);
  });

  test("rejects an expired token", () => {
    expect(isAuthenticated(makeToken({ exp: nowSeconds() - 1 }))).toBe(false);
  });

  test("rejects a token without an expiry", () => {
    expect(isAuthenticated(makeToken({ registered: true }))).toBe(false);
  });

  test.each([
    ["undefined", undefined],
    ["an empty string", ""],
    ["a token with the wrong number of parts", "a.b"],
    ["a payload that is not base64 JSON", "a.%%%.c"],
    ["a payload that is a JSON array", `x.${Buffer.from("[1]").toString("base64url")}.y`],
  ])("rejects %s without throwing", (_label, token) => {
    expect(isAuthenticated(token)).toBe(false);
  });

  test("rejects a non-numeric expiry", () => {
    expect(isAuthenticated(makeToken({ exp: "9999999999" }))).toBe(false);
    expect(tokenExpiresAt(makeToken({ exp: "9999999999" }))).toBeNull();
  });
});

describe("role claims", () => {
  test("read the admin, officer and registered claims", () => {
    const token = makeToken({ admin: true, officer: true, registered: true });
    expect(isTokenAdmin(token)).toBe(true);
    expect(isTokenOfficer(token)).toBe(true);
    expect(isTokenRegistered(token)).toBe(true);
  });

  test("default to false when a claim is missing or the token is malformed", () => {
    const token = makeToken({});
    expect(isTokenAdmin(token)).toBe(false);
    expect(isTokenOfficer(token)).toBe(false);
    expect(isTokenRegistered(token)).toBe(false);
    expect(isTokenAdmin("not-a-token")).toBe(false);
  });
});
