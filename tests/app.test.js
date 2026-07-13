import assert from "node:assert/strict";
import test from "node:test";

import {
  createState,
  withDateTimeInput,
  withMode,
  withTimestampInput,
} from "../src/app.js";

test("createState initializes both fields from the same instant", () => {
  const state = createState(0, "utc");

  assert.equal(state.timestamp, 0);
  assert.equal(state.timestampInput, "0");
  assert.equal(state.dateTimeInput, "1970-01-01T00:00:00.000");
  assert.equal(state.status, "ready");
});

test("timestamp edits update date-time and retain invalid text safely", () => {
  const valid = withTimestampInput(createState(0, "utc"), "1001");
  assert.equal(valid.dateTimeInput, "1970-01-01T00:00:01.001");

  const invalid = withTimestampInput(valid, "one second");
  assert.equal(invalid.timestamp, 1001);
  assert.equal(invalid.dateTimeInput, valid.dateTimeInput);
  assert.equal(invalid.status, "invalid");
  assert.match(invalid.timestampError, /integer/);
});

test("date-time edits update timestamp and retain invalid text safely", () => {
  const valid = withDateTimeInput(
    createState(0, "utc"),
    "2024-02-29T12:00:00.123",
  );
  assert.equal(
    valid.timestampInput,
    String(Date.UTC(2024, 1, 29, 12, 0, 0, 123)),
  );

  const invalid = withDateTimeInput(valid, "2023-02-29T12:00");
  assert.equal(invalid.timestamp, valid.timestamp);
  assert.equal(invalid.timestampInput, valid.timestampInput);
  assert.equal(invalid.status, "invalid");
});

test("mode changes preserve the canonical instant", () => {
  const local = createState(Date.UTC(2024, 0, 15, 12), "local");
  const utc = withMode(local, "utc");

  assert.equal(utc.timestamp, local.timestamp);
  assert.equal(utc.timestampInput, local.timestampInput);
  assert.equal(utc.dateTimeInput, "2024-01-15T12:00:00.000");
  assert.equal(utc.zoneLabel, "UTC · UTC+00:00");
});

test("mode changes keep the previous mode when the instant cannot be displayed", () => {
  const utc = createState(-62_135_596_800_000, "utc");
  const local = withMode(utc, "local");

  assert.equal(local.timestamp, utc.timestamp);
  assert.equal(local.mode, "utc");
  assert.equal(local.status, "invalid");
  assert.match(local.dateTimeError, /cannot be shown/);
});
