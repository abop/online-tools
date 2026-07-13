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
  if (!validMode(mode)) {
    throw new TypeError("Unknown time-zone mode.");
  }

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError("Invalid timestamp.");
  }

  const value = components(date, mode);

  if (value.year < 1) {
    throw new RangeError("Date cannot be represented by datetime-local.");
  }

  return `${pad(value.year, 4)}-${pad(value.month)}-${pad(value.day)}T${pad(
    value.hour,
  )}:${pad(value.minute)}:${pad(value.second)}.${pad(value.millisecond, 3)}`;
}

export function parseDateTime(input, mode) {
  if (!validMode(mode)) {
    throw new TypeError("Unknown time-zone mode.");
  }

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

  if (parts.year < 1) {
    return { ok: false, error: "Enter a valid date and time." };
  }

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
  if (mode === "utc") {
    return "UTC · UTC+00:00";
  }

  if (!validMode(mode)) {
    throw new TypeError("Unknown time-zone mode.");
  }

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
