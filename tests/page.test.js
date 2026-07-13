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
  assert.match(html, /id="timestamp-error"[^>]*aria-live="polite"/);
  assert.match(html, /id="date-time-error"[^>]*aria-live="polite"/);
  assert.match(html, /id="zone-label"/);
  assert.match(html, /role="group"[^>]*aria-label="Time zone"/);
  assert.match(html, />LOCAL</);
  assert.match(html, />UTC</);
});

test("page declares the approved SVG favicon", async () => {
  assert.match(
    html,
    /<link\s+rel="icon"\s+href="\.\/favicon\.svg"\s+type="image\/svg\+xml">/,
  );

  const favicon = await readFile(
    new URL("../favicon.svg", import.meta.url),
    "utf8",
  );

  assert.match(favicon, /<svg[^>]*role="img"[^>]*aria-labelledby="favicon-title"/);
  assert.match(
    favicon,
    /<title id="favicon-title">Unix timestamp clock<\/title>/,
  );

  for (const value of ["#080b0a", "#2b3531", "#63e69b"]) {
    assert.match(favicon.toLowerCase(), new RegExp(value));
  }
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
