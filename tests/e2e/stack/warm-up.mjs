// Visits every page once so `next dev` compiles it before the tests run. Without this, the first
// test to open a page waits for the compile too, and can time out (CI starts with nothing compiled).
//
//   node tests/e2e/stack/warm-up.mjs        (after `npm run e2e:up`)
//
// Protected pages redirect to /login without a session, so it signs a login token the same way
// tests/e2e/support/auth.ts does (that file is TypeScript, which plain Node can't import).
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:8100";
const SESSION_SECRET = process.env.E2E_SESSION_SECRET ?? "e2e-throwaway-secret-not-for-real-use";
const users = JSON.parse(readFileSync(new URL("./users.json", import.meta.url), "utf8"));

function tokenFor(role) {
  const user = users[role];
  const base64url = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const header = base64url({ alg: "HS256", typ: "JWT" });
  const payload = base64url({
    uuid: user.uuid,
    admin: user.accessType === "ADMIN" || user.accessType === "SUPERADMIN",
    superAdmin: user.accessType === "SUPERADMIN",
    officer: user.accessType === "OFFICER",
    registered: user.state !== "PENDING",
    iat: now,
    exp: now + 60 * 60,
  });
  const signature = createHmac("sha256", SESSION_SECRET).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}

// [role, path]: the admin can open every page except /register, which needs an unregistered user.
const PAGES = [
  [null, "/login"],
  ["pending", "/register"],
  ...["/home", "/events", "/profile", "/resources", "/controlpanel"].map((p) => ["admin", p]),
  ...["/internship", "/internship/apply", "/internship/officer", "/internship/admin"].map((p) => ["admin", p]),
];

// A cold `next dev` sometimes drops the connection while it compiles a page (seen in CI-like runs
// as ECONNRESET), so try each page a few times before giving up.
const ATTEMPTS = 3;

async function visit(role, path) {
  for (let attempt = 1; ; attempt++) {
    const started = Date.now();
    try {
      const response = await fetch(BASE_URL + path, {
        headers: role ? { Cookie: `token=${tokenFor(role)}` } : {},
        // A redirect means the login didn't work; following it would only warm the wrong page.
        redirect: "manual",
        signal: AbortSignal.timeout(180_000),
      });
      console.log(`${response.status} ${path} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
      if (response.status === 200) return;
      if (response.status < 500 || attempt === ATTEMPTS) {
        throw new Error(`Expected 200 from ${path}, got ${response.status}. Is the session secret right?`);
      }
    } catch (error) {
      if (attempt === ATTEMPTS || error.message.startsWith("Expected 200")) throw error;
      console.log(`retrying ${path} after: ${error.cause?.code ?? error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

for (const [role, path] of PAGES) await visit(role, path);
