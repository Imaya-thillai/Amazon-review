import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(import.meta.url);

test("built Lambda handlers exist and export handler", () => {
  const gen = require(join(process.cwd(), "dist/generate-plan/index.js"));
  const list = require(join(process.cwd(), "dist/list-plans/index.js"));
  assert.equal(typeof gen.handler, "function");
  assert.equal(typeof list.handler, "function");
});

test("generate-plan handler validates missing fields with 400", async () => {
  process.env.PLANS_TABLE_NAME = "HerPathPlansTest";
  const { handler } = require(join(process.cwd(), "dist/generate-plan/index.js"));
  const res = await handler({
    httpMethod: "POST",
    body: JSON.stringify({ userId: "maya@example.com" }),
  });
  assert.equal(res.statusCode, 400);
  assert.equal(res.headers["Access-Control-Allow-Origin"], "*");
  const parsed = JSON.parse(res.body);
  assert.match(parsed.error, /Missing or invalid required fields/);
});

test("generate-plan handler returns 200 on OPTIONS preflight", async () => {
  const { handler } = require(join(process.cwd(), "dist/generate-plan/index.js"));
  const res = await handler({ httpMethod: "OPTIONS" });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["Access-Control-Allow-Origin"], "*");
});

test("list-plans handler validates missing userId with 400", async () => {
  process.env.PLANS_TABLE_NAME = "HerPathPlansTest";
  const { handler } = require(join(process.cwd(), "dist/list-plans/index.js"));
  const res = await handler({
    httpMethod: "GET",
    pathParameters: {},
  });
  assert.equal(res.statusCode, 400);
  assert.equal(res.headers["Access-Control-Allow-Origin"], "*");
});

test("bedrock-plan uses amazon.nova-lite-v1:0 and explicit maxTokens", () => {
  const src = readFileSync(join(process.cwd(), "lambda/bedrock-plan.ts"), "utf8");
  assert.match(src, /amazon\.nova-lite-v1:0/);
  assert.match(src, /maxTokens:\s*3200/);
});
