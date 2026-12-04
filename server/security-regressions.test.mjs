import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { requireSessionSecret } from "./session-secret.ts";
import { getScreeningReminderStatus } from "./screening-reminder-status.ts";

test("both server entry points require a configured session signing value", () => {
  for (const value of [undefined, "", "  ".repeat(20), "short"]) {
    assert.throws(() => requireSessionSecret(value), /SESSION_SECRET must be set/);
  }
  const testValue = "this-is-synthetic-not-a-production-session-value";
  assert.equal(requireSessionSecret(testValue), testValue);
  for (const path of ["index.ts", "backend-only.ts"]) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /const sessionSecret = requireSessionSecret\(process\.env\.SESSION_SECRET\)/);
    assert.match(source, /secret: sessionSecret,/);
  }
});

test("non-recurring completions do not invoke the notification scheduler", async () => {
  let attempts = 0;
  const status = await getScreeningReminderStatus(false, async () => {
    attempts++;
    return "fixture-job";
  });
  assert.equal(status, "not_required");
  assert.equal(attempts, 0);
});

test("reminder outcomes distinguish disabled service, absent contact, and failures", async () => {
  assert.equal(await getScreeningReminderStatus(true, async () => "fixture-job"), "scheduled");
  assert.equal(await getScreeningReminderStatus(true, async () => "disabled"), "disabled");
  assert.equal(await getScreeningReminderStatus(true, async () => null), "no_contact");
  assert.equal(await getScreeningReminderStatus(true, async () => ""), "failed");
  assert.equal(await getScreeningReminderStatus(true, async () => {
    throw new Error("Synthetic scheduling failure");
  }), "failed");
});

test("both completion endpoints return the optional status on the saved record", () => {
  const source = readFileSync(new URL("routes.ts", import.meta.url), "utf8");
  assert.equal(source.match(/res\.json\(\{ \.\.\.completed, reminderStatus \}\)/g)?.length, 2);
});

test("mobile completion shows an informational warning when no reminder was scheduled", () => {
  const source = readFileSync(new URL("../BioScreenMobile/app/(tabs)/upcoming-tests.tsx", import.meta.url), "utf8");
  assert.equal(source.match(/apiRequest<CompletionResponse>\(/g)?.length, 2);
  const warningBlock = source.slice(source.indexOf("const reminderUnavailable ="), source.indexOf("onError: (error: any)"));
  for (const status of ["failed", "disabled", "no_contact"]) assert.match(warningBlock, new RegExp('reminderStatus === "' + status + '"'));
  assert.match(warningBlock, /type: reminderUnavailable \? "info" : "success"/);
});
