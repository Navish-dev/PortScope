import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { listeners, parseReport, changes } from "../src/reports.js";
test("compares identities even when the total stays constant", () => {
  assert.deepEqual(changes([123, 234], [234, 345]), {
    Added: [345],
    Removed: [123],
    Unchanged: [234],
  });
});

const report = readFileSync("scan_report.txt", "utf8");
test("reads the supplied file and rejects incomplete results", () => {
  const parsed = parseReport(report);
  assert.equal(parsed.ports.length, 12);
  assert.equal(parsed.total, 1024);
  assert.equal(parsed.names[21], "ftp");
  assert.throws(() => parseReport(report.replace("12 open", "13 open")));
  assert.throws(() => parseReport(report.replace(/^21 +OPEN/m, "0 OPEN")));
});
test("deduplicates listeners and excludes active connections", () => {
  assert.deepEqual(
    listeners(`TCP 127.0.0.1:3000 0.0.0.0:0 LISTENING
    TCP 127.0.0.1:3000 127.0.0.1:4422 ESTABLISHED
    TCP 127.0.0.1:4422 127.0.0.1:3000 ESTABLISHED
    LISTEN 0 128 [::]:3000 [::]:*
    LISTEN 0 128 *:80 *:*`),
    [80, 3000],
  );
});
