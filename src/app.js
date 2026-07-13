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
  try {
    return createState(state.timestamp, mode);
  } catch {
    return {
      ...state,
      timestampError: "",
      dateTimeError: "This instant cannot be shown in the selected time zone.",
      status: "invalid",
    };
  }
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
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.mode === state.mode),
      );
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
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) {
        return;
      }

      event.preventDefault();
      const next = modeButtons.find((item) => item !== button);
      next.focus();
      next.click();
    });
  }

  render();
}

if (typeof document !== "undefined") {
  mountApp(document);
}
