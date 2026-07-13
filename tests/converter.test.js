import assert from "node:assert/strict";
import test from "node:test";

import {
  formatDateTime,
  getZoneLabel,
  parseDateTime,
  parseTimestamp,
} from "../src/converter.js";

test("parseTimestamp accepts epoch, negative, and millisecond timestamps", () => {
  assert.deepEqual(parseTimestamp("0"), { ok: true, value: 0 });
  assert.deepEqual(parseTimestamp("-1"), { ok: true, value: -1 });
  assert.deepEqual(parseTimestamp(" 1700000000123 "), {
    ok: true,
    value: 1700000000123,
  });
});

test("parseTimestamp rejects empty, fractional, and out-of-range input", () => {
  assert.equal(parseTimestamp("").ok, false);
  assert.equal(parseTimestamp("12.5").ok, false);
  assert.equal(parseTimestamp("8640000000000001").ok, false);
});

test("UTC formatting and parsing preserve millisecond precision", () => {
  const timestamp = Date.UTC(2024, 1, 29, 23, 59, 58, 7);
  const formatted = formatDateTime(timestamp, "utc");
  assert.equal(formatted, "2024-02-29T23:59:58.007");
  assert.deepEqual(parseDateTime(formatted, "utc"), {
    ok: true,
    value: timestamp,
  });
});

test("local formatting and parsing round-trip the same instant", () => {
  const timestamp = Date.UTC(2024, 0, 15, 12, 34, 56, 789);
  assert.deepEqual(
    parseDateTime(formatDateTime(timestamp, "local"), "local"),
    { ok: true, value: timestamp },
  );
});

test("date-time parsing rejects impossible dates and skipped local times", () => {
  assert.equal(parseDateTime("0000-01-01T00:00:00.000", "utc").ok, false);
  assert.equal(parseDateTime("2023-02-29T10:00:00.000", "utc").ok, false);
  assert.equal(parseDateTime("2024-03-10T02:30:00.000", "local").ok, false);
});

test("zone labels expose UTC or the current IANA zone and offset", () => {
  assert.equal(getZoneLabel("utc", 0), "UTC · UTC+00:00");
  assert.match(
    getZoneLabel("local", Date.UTC(2024, 0, 15)),
    /^America\/New_York · UTC-05:00$/,
  );
});
