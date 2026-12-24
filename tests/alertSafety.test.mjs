// Run: node --test tests/alertSafety.test.mjs   (Node 22.18+ for the .ts import)
// Uses the in-memory store, so make sure no Redis env is set for the test.
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

import { test } from "node:test";
import assert from "node:assert/strict";

const { default: register } = await import("../api/auth/register.js");
const { default: login } = await import("../api/auth/login.js");
const { default: alerts } = await import("../api/alerts/index.js");
const { default: confirm } = await import("../api/alerts/[id]/confirm.js");
const { LOGIN_LOCK } = await import("../api/_lib/alerts.js");
const { escapeHtml } = await import("../src/lib/escapeHtml.ts");

function call(handler, { method = "GET", body, token, query } = {}) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      setHeader() {},
      json(b) { resolve({ status: this.statusCode, body: b }); },
    };
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    handler({ method, body, headers, query: query || {} }, res);
  });
}

const ann = await call(register, { method: "POST", body: { handle: "ann", password: "1234", name: "Ann" } });
const bob = await call(register, { method: "POST", body: { handle: "bob", password: "5678", name: "Bob" } });
const cat = await call(register, { method: "POST", body: { handle: "cat", password: "9999", name: "Cat" } });

test("public feed and post reply never include the reporter's handle", async () => {
  const posted = await call(alerts, {
    method: "POST", token: ann.body.token,
    body: { type: "hazard", location: "Bruce Hwy, Gin Gin", message: "Cow on the road", lat: -24.99, lon: 151.95 },
  });
  assert.equal(posted.status, 200);
  assert.equal(posted.body.handle, undefined);
  assert.equal(posted.body.by, undefined);
  assert.equal(posted.body.name, "Ann");

  const feed = await call(alerts);
  assert.equal(feed.status, 200);
  assert.ok(feed.body.length >= 1);
  for (const a of feed.body) {
    assert.equal(a.handle, undefined);
    assert.equal(a.by, undefined);
  }
  assert.equal(feed.body[0].lat, -24.99);
});

test("you can't confirm your own alert, and others confirm once each", async () => {
  const posted = await call(alerts, {
    method: "POST", token: ann.body.token,
    body: { type: "roadworks", location: "Warrego Hwy", message: "Lane closed" },
  });
  const id = posted.body.id;

  const own = await call(confirm, { method: "POST", token: ann.body.token, query: { id } });
  assert.equal(own.status, 403);

  const b1 = await call(confirm, { method: "POST", token: bob.body.token, query: { id } });
  assert.equal(b1.status, 200);
  assert.equal(b1.body.confirms, 1);
  assert.equal(b1.body.by, undefined);

  const b2 = await call(confirm, { method: "POST", token: bob.body.token, query: { id } });
  assert.equal(b2.status, 409);

  const c1 = await call(confirm, { method: "POST", token: cat.body.token, query: { id } });
  assert.equal(c1.body.confirms, 2);
});

test("old alerts saved before this change (no 'by' list) can still be confirmed", async () => {
  const posted = await call(alerts, {
    method: "POST", token: ann.body.token,
    body: { type: "info", location: "Gateway Mwy", message: "Old style" },
  });
  // simulate a pre-change record
  globalThis.__tmDb.alerts.find((a) => a.id === posted.body.id).by = undefined;
  const r = await call(confirm, { method: "POST", token: bob.body.token, query: { id: posted.body.id } });
  assert.equal(r.status, 200);
});

test("wrong PINs lock the handle, and a lock doesn't block other drivers", async () => {
  for (let i = 0; i < LOGIN_LOCK.after; i++) {
    const r = await call(login, { method: "POST", body: { handle: "bob", password: "0000" } });
    assert.equal(r.status, 401);
  }
  const locked = await call(login, { method: "POST", body: { handle: "bob", password: "5678" } });
  assert.equal(locked.status, 429);
  assert.match(locked.body.error, /Try again in 15 min/);

  const other = await call(login, { method: "POST", body: { handle: "cat", password: "9999" } });
  assert.equal(other.status, 200);

  // unknown handles get the same 401 and aren't stored
  const ghost = await call(login, { method: "POST", body: { handle: "nobody", password: "x" } });
  assert.equal(ghost.status, 401);
  assert.equal(globalThis.__tmDb.loginFails.nobody, undefined);
});

test("a good PIN clears the wrong-PIN count", async () => {
  for (let i = 0; i < LOGIN_LOCK.after - 1; i++) {
    await call(login, { method: "POST", body: { handle: "cat", password: "0000" } });
  }
  const ok = await call(login, { method: "POST", body: { handle: "cat", password: "9999" } });
  assert.equal(ok.status, 200);
  const again = await call(login, { method: "POST", body: { handle: "cat", password: "0000" } });
  assert.equal(again.status, 401); // not locked: the count started over
});

test("escapeHtml makes driver text safe for map popups", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('hi')">`),
    "&lt;img src=x onerror=&quot;alert(&#39;hi&#39;)&quot;&gt;",
  );
  assert.equal(escapeHtml("Fish & chips"), "Fish &amp; chips");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(42), "42");
});
