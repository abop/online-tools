# Unix Timestamp Converter Design

## Goal

Build a minimal, static Unix timestamp converter and publish it at
`https://abop.github.io/online-tools/`. The tool keeps a millisecond Unix
timestamp and a date-time control synchronized in both directions.

## Scope

The first version includes:

- A millisecond Unix timestamp text input.
- A date-time control with millisecond precision.
- Immediate two-way synchronization between the inputs.
- A switch between the browser's current time zone and UTC.
- A visible label for the active time zone.
- Responsive desktop and mobile layouts.
- Inline validation for malformed, impossible, or out-of-range values.

Copy buttons, second-based timestamps, live clocks, history, and additional
time zones are intentionally excluded.

## User Interface

The page uses a single centered converter card with a quiet, high-contrast
visual style. On wider screens, the timestamp and date-time fields occupy two
equal columns. On narrow screens, they stack vertically.

The timestamp field is a text input with a numeric input mode so that invalid
text can be validated explicitly. The date-time field uses
`datetime-local` with a one-millisecond step. A two-option segmented control
selects `Current time zone` or `UTC`. The active zone is displayed as an IANA
name such as `Asia/Shanghai`, with `UTC` shown for UTC mode.

The page initializes both fields to the current instant. Labels, focus states,
error messages, and control grouping remain usable with a keyboard and screen
reader.

## Architecture

The application is dependency-free and split into small static files:

- `index.html` contains the semantic form structure.
- `styles.css` contains the responsive presentation.
- `src/converter.js` contains pure parsing and formatting functions.
- `src/app.js` owns DOM events and synchronization state.
- `tests/converter.test.js` tests conversion behavior using Node's built-in
  test runner.
- `.github/workflows/pages.yml` verifies and deploys the static site with
  GitHub Pages Actions.

There is no build step. Browsers load ES modules directly, and GitHub Pages
publishes the repository contents as the site artifact.

## Data Flow

The millisecond timestamp is the canonical instant while either input is
valid.

1. Editing the timestamp parses an integer within JavaScript's supported Date
   range, then formats the date-time field in the active zone.
2. Editing the date-time field parses its calendar components. Local mode uses
   the browser's local time-zone rules; UTC mode uses UTC calendar arithmetic.
   The resulting instant updates the timestamp field.
3. Switching zones preserves the canonical timestamp and only reformats the
   date-time field and zone label.
4. Invalid input displays an error associated with the edited field and does
   not overwrite the other field's last valid value.

Local calendar values are round-tripped after parsing. This rejects values
that the JavaScript Date API would silently normalize, such as impossible
calendar dates or local times skipped by daylight-saving transitions. For an
ambiguous repeated local time, the browser's standard earlier-offset choice is
used.

## Validation and Edge Cases

- Timestamps must be base-10 integers representing milliseconds.
- Supported timestamps are limited to JavaScript's Date range of
  `-8640000000000000` through `8640000000000000` milliseconds.
- Date-time input requires year, month, day, hour, and minute; omitted seconds
  and milliseconds default to zero if a browser supplies such a value.
- Leap years, dates before 1970, negative timestamps, and the epoch are valid.
- Empty and malformed inputs are invalid but never cause uncaught errors.
- The current-zone label falls back to `Local time` if the browser does not
  report an IANA zone name.

## Testing

Pure conversion tests cover:

- Epoch, negative timestamps, and millisecond precision.
- Formatting and parsing in UTC.
- Formatting and parsing in the current browser time zone.
- Leap-day validation and impossible calendar values.
- Timestamp integer, range, and empty-input validation.
- Preservation of the instant when display zones change.

A lightweight static check verifies that the required page controls and module
entry point exist. Deployment runs the complete test suite before uploading
the Pages artifact.

## Deployment

The local repository uses the `main` branch and is published as the public
GitHub repository `abop/online-tools`. A GitHub Actions workflow runs tests on
pushes to `main`, uploads the static repository files, and deploys them through
GitHub Pages. The repository's Pages source must be set to GitHub Actions.

GitHub CLI authentication must be restored before the repository can be
created, pushed, and configured remotely.
