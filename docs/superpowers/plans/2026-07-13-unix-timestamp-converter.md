# Unix Timestamp Converter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and publish a minimal Terminal Dark web tool that keeps a millisecond Unix timestamp and a date-time control synchronized in local time or UTC.

**Architecture:** A dependency-free ES module contains parsing and formatting rules, while a second module owns immutable UI state transitions and DOM binding. Static HTML and CSS implement the approved design system, Node's built-in test runner verifies domain, state, markup, and deployment contracts, and GitHub Actions deploys the repository directly to Pages.

**Tech Stack:** HTML5, CSS, browser ES modules, Node.js 24 built-in test runner, GitHub Actions, GitHub Pages.

## Global Constraints

- Runtime dependencies: none.
- Date-time precision: exactly one millisecond.
- Time-zone modes: exactly `LOCAL` and `UTC`.
- Switching modes preserves the canonical millisecond timestamp.
- Invalid input never overwrites the opposite field's last valid value.
- Visual direction: approved Terminal Dark tokens and component rules from the design spec.
- Responsive breakpoint: `720px`; no horizontal page scrolling at `320px`.
- Accessibility: visible labels and focus, linked errors, keyboard-operable zone control, restrained live status, 200% zoom support.
- Motion: `120–160ms` color, border, and opacity transitions only; respect reduced motion.
- Deployment target: public repository `abop/online-tools`, project page `https://abop.github.io/online-tools/`.

---

## File Structure

- `package.json`: ES module mode and the single test command.
- `index.html`: semantic converter markup and module entry point.
- `styles.css`: Terminal Dark tokens, components, states, and responsive rules.
- `src/converter.js`: pure timestamp and calendar parsing, formatting, and zone labeling.
- `src/app.js`: immutable converter state transitions and browser DOM binding.
- `tests/converter.test.js`: domain conversion and validation tests.
- `tests/app.test.js`: bidirectional state and zone-switching tests.
- `tests/page.test.js`: static semantic and design-system contract tests.
- `tests/deployment.test.js`: Pages workflow contract tests.
- `.github/workflows/pages.yml`: test and GitHub Pages deployment workflow.
- `.nojekyll`: explicit static-file publishing marker.
- `README.md`: use, development, and deployment notes.

### Task 1: Timestamp Conversion Core

**Files:**
- Create: `package.json`
- Create: `tests/converter.test.js`
- Create: `src/converter.js`

**Interfaces:**
- Consumes: browser `Date` and `Intl.DateTimeFormat`.
- Produces:
  - `parseTimestamp(input: string): { ok: true, value: number } | { ok: false, error: string }`
  - `formatDateTime(timestamp: number, mode: "local" | "utc"): string`
  - `parseDateTime(input: string, mode: "local" | "utc"): { ok: true, value: number } | { ok: false, error: string }`
  - `getZoneLabel(mode: "local" | "utc", timestamp: number): string`

- [ ] **Step 1: Add the test command and failing domain tests**

Create `package.json`:

```json
{
  "name": "unix-timestamp-converter",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "TZ=America/New_York node --test"
  }
}
```

Create `tests/converter.test.js`:

```js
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
```

- [ ] **Step 2: Run the tests and verify RED**

Run: `npm test -- tests/converter.test.js`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/converter.js`.

- [ ] **Step 3: Implement the pure conversion module**

Create `src/converter.js` with:

```js
const DATE_TIME_PATTERN =
  /^(\d{4,6})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;
const DATE_LIMIT = 8_640_000_000_000_000;

const pad = (value, length = 2) => String(value).padStart(length, "0");
const validMode = (mode) => mode === "local" || mode === "utc";

function components(date, mode) {
  const prefix = mode === "utc" ? "getUTC" : "get";
  return {
    year: date[`${prefix}FullYear`](),
    month: date[`${prefix}Month`]() + 1,
    day: date[`${prefix}Date`](),
    hour: date[`${prefix}Hours`](),
    minute: date[`${prefix}Minutes`](),
    second: date[`${prefix}Seconds`](),
    millisecond: date[`${prefix}Milliseconds`](),
  };
}

function sameComponents(actual, expected) {
  return Object.keys(expected).every((key) => actual[key] === expected[key]);
}

function buildDate(parts, mode) {
  const date = new Date(0);
  if (mode === "utc") {
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
    date.setUTCHours(
      parts.hour,
      parts.minute,
      parts.second,
      parts.millisecond,
    );
  } else {
    date.setHours(0, 0, 0, 0);
    date.setFullYear(parts.year, parts.month - 1, parts.day);
    date.setHours(
      parts.hour,
      parts.minute,
      parts.second,
      parts.millisecond,
    );
  }
  return date;
}

export function parseTimestamp(input) {
  const normalized = String(input).trim();
  if (!/^-?\d+$/.test(normalized)) {
    return { ok: false, error: "Enter an integer in milliseconds." };
  }
  const value = Number(normalized);
  if (
    !Number.isSafeInteger(value) ||
    value < -DATE_LIMIT ||
    value > DATE_LIMIT ||
    Number.isNaN(new Date(value).getTime())
  ) {
    return {
      ok: false,
      error: "Timestamp is outside the supported date range.",
    };
  }
  return { ok: true, value };
}

export function formatDateTime(timestamp, mode) {
  if (!validMode(mode)) throw new TypeError("Unknown time-zone mode.");
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) throw new RangeError("Invalid timestamp.");
  const value = components(date, mode);
  if (value.year < 1) {
    throw new RangeError("Date cannot be represented by datetime-local.");
  }
  return `${pad(value.year, 4)}-${pad(value.month)}-${pad(value.day)}T${pad(
    value.hour,
  )}:${pad(value.minute)}:${pad(value.second)}.${pad(value.millisecond, 3)}`;
}

export function parseDateTime(input, mode) {
  if (!validMode(mode)) throw new TypeError("Unknown time-zone mode.");
  const match = DATE_TIME_PATTERN.exec(String(input));
  if (!match) {
    return { ok: false, error: "Enter a valid date and time." };
  }
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6] ?? 0),
    millisecond: Number((match[7] ?? "0").padEnd(3, "0")),
  };
  const date = buildDate(parts, mode);
  if (
    Number.isNaN(date.getTime()) ||
    !sameComponents(components(date, mode), parts)
  ) {
    return {
      ok: false,
      error: "Date and time does not exist in this zone.",
    };
  }
  return { ok: true, value: date.getTime() };
}

export function getZoneLabel(mode, timestamp) {
  if (mode === "utc") return "UTC · UTC+00:00";
  if (!validMode(mode)) throw new TypeError("Unknown time-zone mode.");
  const date = new Date(timestamp);
  const zone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Local time";
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const absolute = Math.abs(offset);
  return `${zone} · UTC${sign}${pad(Math.floor(absolute / 60))}:${pad(
    absolute % 60,
  )}`;
}
```

- [ ] **Step 4: Run the domain tests and verify GREEN**

Run: `npm test -- tests/converter.test.js`

Expected: 6 tests pass, 0 fail.

- [ ] **Step 5: Commit the conversion core**

```bash
git add package.json src/converter.js tests/converter.test.js
git commit -m "feat: add timestamp conversion core"
```

### Task 2: Bidirectional Application State and DOM Binding

**Files:**
- Create: `tests/app.test.js`
- Create: `src/app.js`

**Interfaces:**
- Consumes: the four exports from `src/converter.js`.
- Produces:
  - `createState(timestamp: number, mode?: "local" | "utc"): ConverterState`
  - `withTimestampInput(state: ConverterState, input: string): ConverterState`
  - `withDateTimeInput(state: ConverterState, input: string): ConverterState`
  - `withMode(state: ConverterState, mode: "local" | "utc"): ConverterState`
  - `mountApp(document: Document, now?: () => number): void`

- [ ] **Step 1: Write failing synchronization tests**

Create `tests/app.test.js`:

```js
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
  assert.equal(valid.timestampInput, String(Date.UTC(2024, 1, 29, 12, 0, 0, 123)));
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
```

- [ ] **Step 2: Run the state tests and verify RED**

Run: `npm test -- tests/app.test.js`

Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `src/app.js`.

- [ ] **Step 3: Implement state transitions and DOM binding**

Create `src/app.js`. It must:

```js
import {
  formatDateTime,
  getZoneLabel,
  parseDateTime,
  parseTimestamp,
} from "./converter.js";

const cleanErrors = { timestampError: "", dateTimeError: "" };

export function createState(timestamp, mode = "local") {
  return {
    timestamp,
    timestampInput: String(timestamp),
    dateTimeInput: formatDateTime(timestamp, mode),
    mode,
    zoneLabel: getZoneLabel(mode, timestamp),
    status: "ready",
    ...cleanErrors,
  };
}

export function withTimestampInput(state, input) {
  const parsed = parseTimestamp(input);
  if (!parsed.ok) {
    return {
      ...state,
      timestampInput: input,
      timestampError: parsed.error,
      dateTimeError: "",
      status: "invalid",
    };
  }
  try {
    return createState(parsed.value, state.mode);
  } catch {
    return {
      ...state,
      timestampInput: input,
      timestampError: "Timestamp cannot be shown by the date-time control.",
      dateTimeError: "",
      status: "invalid",
    };
  }
}

export function withDateTimeInput(state, input) {
  const parsed = parseDateTime(input, state.mode);
  if (!parsed.ok) {
    return {
      ...state,
      dateTimeInput: input,
      dateTimeError: parsed.error,
      timestampError: "",
      status: "invalid",
    };
  }
  return createState(parsed.value, state.mode);
}

export function withMode(state, mode) {
  return createState(state.timestamp, mode);
}

function setError(input, errorNode, message) {
  input.setAttribute("aria-invalid", String(Boolean(message)));
  errorNode.textContent = message;
  errorNode.hidden = !message;
}

export function mountApp(document, now = Date.now) {
  const timestampInput = document.querySelector("#timestamp");
  const dateTimeInput = document.querySelector("#date-time");
  const timestampError = document.querySelector("#timestamp-error");
  const dateTimeError = document.querySelector("#date-time-error");
  const status = document.querySelector("#status");
  const zoneLabel = document.querySelector("#zone-label");
  const modeButtons = [...document.querySelectorAll("[data-mode]")];
  let state = createState(now(), "local");

  const render = () => {
    timestampInput.value = state.timestampInput;
    dateTimeInput.value = state.dateTimeInput;
    zoneLabel.textContent = state.zoneLabel;
    status.textContent = state.status === "ready" ? "READY" : "CHECK INPUT";
    status.dataset.state = state.status;
    setError(timestampInput, timestampError, state.timestampError);
    setError(dateTimeInput, dateTimeError, state.dateTimeError);
    for (const button of modeButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
    }
  };

  timestampInput.addEventListener("input", (event) => {
    state = withTimestampInput(state, event.currentTarget.value);
    render();
  });
  dateTimeInput.addEventListener("input", (event) => {
    state = withDateTimeInput(state, event.currentTarget.value);
    render();
  });
  for (const button of modeButtons) {
    button.addEventListener("click", () => {
      state = withMode(state, button.dataset.mode);
      render();
    });
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const next = modeButtons.find((item) => item !== button);
      next.focus();
      next.click();
    });
  }
  render();
}

if (typeof document !== "undefined") mountApp(document);
```

- [ ] **Step 4: Run all tests and verify GREEN**

Run: `npm test`

Expected: 10 tests pass, 0 fail.

- [ ] **Step 5: Commit application behavior**

```bash
git add src/app.js tests/app.test.js
git commit -m "feat: synchronize timestamp and date inputs"
```

### Task 3: Terminal Dark Page and Responsive Design System

**Files:**
- Create: `tests/page.test.js`
- Create: `index.html`
- Create: `styles.css`

**Interfaces:**
- Consumes: DOM selectors required by `mountApp`.
- Produces: semantic controls with IDs `timestamp`, `date-time`,
  `timestamp-error`, `date-time-error`, `status`, and `zone-label`, plus two
  `[data-mode]` buttons.

- [ ] **Step 1: Write failing markup and design-token tests**

Create `tests/page.test.js`:

```js
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");

test("page exposes the synchronized controls and linked errors", () => {
  assert.match(html, /id="timestamp"/);
  assert.match(html, /id="date-time"[^>]*type="datetime-local"/);
  assert.match(html, /step="0\.001"/);
  assert.match(html, /aria-describedby="timestamp-error"/);
  assert.match(html, /aria-describedby="date-time-error"/);
  assert.match(html, /data-mode="local"/);
  assert.match(html, /data-mode="utc"/);
  assert.match(html, /src="\.\/src\/app\.js"/);
});

test("page exposes readable live status and time-zone text", () => {
  assert.match(html, /id="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="zone-label"/);
  assert.match(html, />LOCAL</);
  assert.match(html, />UTC</);
});

test("stylesheet implements the approved design tokens and breakpoint", () => {
  for (const value of [
    "#080b0a",
    "#101513",
    "#161c19",
    "#2b3531",
    "#edf4f0",
    "#909c96",
    "#63e69b",
    "#ff7b7b",
  ]) {
    assert.match(css.toLowerCase(), new RegExp(value));
  }
  assert.match(css, /@media\s*\(max-width:\s*720px\)/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /color-scheme:\s*dark/);
});
```

- [ ] **Step 2: Run the page tests and verify RED**

Run: `npm test -- tests/page.test.js`

Expected: FAIL with `ENOENT` for `index.html`.

- [ ] **Step 3: Create semantic page markup**

Create `index.html` with the full structure below:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#080b0a">
    <meta
      name="description"
      content="Convert Unix timestamps in milliseconds to local or UTC date and time."
    >
    <title>Unix Timestamp Converter</title>
    <link rel="stylesheet" href="./styles.css">
  </head>
  <body>
    <main class="converter" aria-labelledby="page-title">
      <div class="topline">
        <span>EPOCH / CONVERTER</span>
        <span class="status-wrap">
          <span class="status-dot" aria-hidden="true"></span>
          <span id="status" aria-live="polite">READY</span>
        </span>
      </div>
      <div class="heading">
        <div>
          <h1 id="page-title">Unix Timestamp</h1>
          <p>milliseconds ↔ date.time</p>
        </div>
        <div class="zone">
          <div class="segments" aria-label="Time zone">
            <button type="button" data-mode="local" aria-pressed="true">LOCAL</button>
            <button type="button" data-mode="utc" aria-pressed="false">UTC</button>
          </div>
          <p id="zone-label">Local time</p>
        </div>
      </div>
      <div class="fields">
        <div class="field">
          <label for="timestamp"><span>Milliseconds</span><span>INT</span></label>
          <input
            id="timestamp"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            spellcheck="false"
            aria-describedby="timestamp-error"
          >
          <p id="timestamp-error" class="error" hidden></p>
        </div>
        <div class="field">
          <label for="date-time"><span>Date &amp; time</span><span>LOCAL / UTC</span></label>
          <input
            id="date-time"
            type="datetime-local"
            step="0.001"
            aria-describedby="date-time-error"
          >
          <p id="date-time-error" class="error" hidden></p>
        </div>
      </div>
      <div class="metadata"><span>PRECISION: 1 MS</span><span>RANGE VALIDATED</span></div>
    </main>
    <script type="module" src="./src/app.js"></script>
  </body>
</html>
```

- [ ] **Step 4: Implement the Terminal Dark stylesheet**

Create `styles.css` using every approved token as a custom property. Implement:

```css
:root {
  color-scheme: dark;
  --color-canvas: #080b0a;
  --color-surface: #101513;
  --color-surface-raised: #161c19;
  --color-border: #2b3531;
  --color-text: #edf4f0;
  --color-muted: #909c96;
  --color-accent: #63e69b;
  --color-accent-ink: #07110b;
  --color-danger: #ff7b7b;
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
}

* { box-sizing: border-box; }
body {
  display: grid;
  min-width: 320px;
  min-height: 100vh;
  margin: 0;
  padding: 24px;
  place-items: center;
  color: var(--color-text);
  background: var(--color-canvas);
  font-family: var(--font-sans);
}
.converter {
  width: min(100%, 820px);
  padding: 32px;
  border: 1px solid var(--color-border);
  background: var(--color-surface);
}
.topline, .status-wrap, .heading, .metadata, label {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.topline, .metadata, label, button {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .1em;
  text-transform: uppercase;
}
.topline { color: var(--color-muted); }
.status-wrap { gap: 8px; }
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent);
  box-shadow: 0 0 12px color-mix(in srgb, var(--color-accent) 70%, transparent);
}
.status-wrap:has([data-state="invalid"]) .status-dot {
  border-radius: 0;
  background: var(--color-danger);
  box-shadow: none;
}
.heading { gap: 24px; margin: 72px 0 18px; align-items: end; }
h1 { margin: 0; font-size: 32px; line-height: 1; letter-spacing: -.05em; }
.heading > div > p { margin: 8px 0 0; color: var(--color-muted); font: 12px/18px var(--font-mono); }
.zone { text-align: right; }
.segments { display: inline-flex; padding: 3px; border: 1px solid var(--color-border); background: var(--color-canvas); }
button {
  min-width: 68px;
  min-height: 40px;
  padding: 0 12px;
  border: 0;
  color: var(--color-muted);
  background: transparent;
  cursor: pointer;
}
button[aria-pressed="true"] { color: var(--color-accent-ink); background: var(--color-accent); }
button:focus-visible, input:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--color-accent) 22%, transparent);
  outline-offset: 2px;
}
#zone-label { letter-spacing: .06em; text-transform: uppercase; }
.fields { display: grid; grid-template-columns: 1fr 1.25fr; border: 1px solid var(--color-border); }
.field { min-width: 0; padding: 18px 16px; background: var(--color-surface-raised); }
.field + .field { border-left: 1px solid var(--color-border); }
label { margin-bottom: 12px; color: var(--color-muted); }
input {
  width: 100%;
  min-height: 40px;
  padding: 6px 0;
  border: 1px solid transparent;
  border-radius: 0;
  color: var(--color-text);
  background: transparent;
  font: 500 16px/24px var(--font-mono);
  font-variant-numeric: tabular-nums;
  transition: border-color 140ms, opacity 140ms;
}
input:hover { border-color: var(--color-muted); }
input[aria-invalid="true"] { border-color: var(--color-danger); }
input::-webkit-calendar-picker-indicator { opacity: .8; cursor: pointer; }
.error { margin: 8px 0 0; color: var(--color-danger); font: 11px/16px var(--font-sans); }
.metadata { margin-top: 18px; color: color-mix(in srgb, var(--color-muted) 72%, transparent); font-size: 9px; }
@media (max-height: 640px) {
  body { place-items: start center; }
}
@media (max-width: 720px) {
  body { padding: 16px; place-items: start center; }
  .converter { padding: 24px 18px; }
  .heading { align-items: start; flex-direction: column; margin-top: 48px; }
  .zone { width: 100%; text-align: left; }
  .segments { width: 100%; }
  button { min-height: 44px; flex: 1; }
  .fields { grid-template-columns: 1fr; }
  .field + .field { border-top: 1px solid var(--color-border); border-left: 0; }
  .metadata { align-items: start; flex-direction: column; gap: 6px; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
}
```

Do not add colors, shadows, gradients, animations, or decorative elements
beyond the exact rules above.

- [ ] **Step 5: Run the complete suite and verify GREEN**

Run: `npm test`

Expected: 13 tests pass, 0 fail.

- [ ] **Step 6: Commit the page and design system**

```bash
git add index.html styles.css tests/page.test.js
git commit -m "feat: build terminal dark converter interface"
```

### Task 4: GitHub Pages Deployment Contract

**Files:**
- Create: `tests/deployment.test.js`
- Create: `.github/workflows/pages.yml`
- Create: `.nojekyll`
- Create: `README.md`

**Interfaces:**
- Consumes: `npm test` and the repository's static root.
- Produces: verified GitHub Pages deployment on every push to `main`.

- [ ] **Step 1: Write the failing workflow contract test**

Create `tests/deployment.test.js`:

```js
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Pages workflow tests before deploying the static root", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/pages.yml", import.meta.url),
    "utf8",
  );
  assert.match(workflow, /push:\s*\n\s+branches:\s*\[main\]/);
  assert.match(workflow, /contents:\s*read/);
  assert.match(workflow, /pages:\s*write/);
  assert.match(workflow, /id-token:\s*write/);
  assert.match(workflow, /run:\s*npm test/);
  assert.match(workflow, /actions\/checkout@v7/);
  assert.match(workflow, /actions\/setup-node@v6/);
  assert.match(workflow, /actions\/configure-pages@v6/);
  assert.match(workflow, /actions\/upload-pages-artifact@v5/);
  assert.match(workflow, /include-hidden-files:\s*true/);
  assert.match(workflow, /path:\s*'\.'/);
  assert.match(workflow, /needs:\s*build/);
  assert.match(workflow, /actions\/deploy-pages@v5/);
});
```

- [ ] **Step 2: Run the deployment test and verify RED**

Run: `npm test -- tests/deployment.test.js`

Expected: FAIL with `ENOENT` for `.github/workflows/pages.yml`.

- [ ] **Step 3: Add the tested Pages workflow**

Create `.github/workflows/pages.yml`:

```yaml
name: Deploy GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v6
        with:
          node-version: 24
          package-manager-cache: false
      - run: npm test
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: '.'
          include-hidden-files: true

  deploy:
    needs: build
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v5
```

- [ ] **Step 4: Add static publishing and usage documentation**

Create an empty `.nojekyll`. Create `README.md` with:

````markdown
# Unix Timestamp Converter

A dependency-free millisecond Unix timestamp converter with synchronized local
time and UTC controls.

## Development

```bash
npm test
python3 -m http.server 4173
```

Open `http://localhost:4173/`.

## Deployment

Pushes to `main` are tested and deployed to
`https://abop.github.io/online-tools/` through GitHub Actions.
````

- [ ] **Step 5: Run the complete suite and verify GREEN**

Run: `npm test`

Expected: 14 tests pass, 0 fail.

- [ ] **Step 6: Commit deployment files**

```bash
git add .github/workflows/pages.yml .nojekyll README.md tests/deployment.test.js
git commit -m "ci: deploy converter to github pages"
```

### Task 5: Browser and Release Verification

**Files:**
- Modify only if a verification failure requires a tested correction.

**Interfaces:**
- Consumes: completed local static site and full test suite.
- Produces: evidence that the behavior, layout, and deployment package meet the
  approved design.

- [ ] **Step 1: Run clean automated verification**

Run:

```bash
npm test
git diff --check
git status --short --branch
```

Expected: all 14 tests pass, `git diff --check` prints nothing, and the branch
has no uncommitted changes.

- [ ] **Step 2: Serve and exercise the real browser UI**

Run: `python3 -m http.server 4173`

Verify in a browser:

- Initial timestamp and date-time describe the same current instant.
- Entering `0` yields the epoch in the selected zone.
- Entering `-1` preserves millisecond precision.
- An invalid timestamp shows `CHECK INPUT`, a linked error, and preserves the
  date-time field.
- Changing the date-time updates the timestamp.
- Switching `LOCAL` and `UTC` preserves the timestamp and updates the visible
  zone label.
- Arrow keys move between the zone buttons.

- [ ] **Step 3: Verify visual and responsive requirements**

Capture desktop `1440×900` and mobile `390×844` screenshots. Confirm:

- Terminal Dark tokens, type hierarchy, and status states match the approved
  system.
- Desktop fields are side by side; mobile fields stack below `720px`.
- There is no page-level horizontal overflow at `320px`.
- Native date-time affordances remain visible.
- Focus is visible, errors are not color-only, reduced motion is honored, and
  200% zoom preserves operation.

- [ ] **Step 4: Inspect the final repository and commits**

Run:

```bash
git log --oneline --decorate -8
git status --short --branch
```

Expected: focused design, conversion, synchronization, interface, and
deployment commits; clean `main`.

- [ ] **Step 5: Restore GitHub access and publish**

Run `gh auth status`. If authentication is invalid, this is the first required
user intervention: ask the user to complete `gh auth login -h github.com`.
After authentication:

```bash
gh repo create abop/online-tools --public --source=. --remote=origin --push
gh api --method POST repos/abop/online-tools/pages -f build_type=workflow
gh run watch --exit-status
curl --fail --location https://abop.github.io/online-tools/
```

If the Pages endpoint already exists, inspect it instead of treating the
duplicate-creation response as a failure. Verify the deployed page returns
success and contains `Unix Timestamp`.
