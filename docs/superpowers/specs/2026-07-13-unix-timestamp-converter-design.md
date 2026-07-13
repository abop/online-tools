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

The page uses the approved **Terminal Dark** design direction: a restrained
developer-tool aesthetic built from near-black surfaces, precise borders,
monospaced data, and a single signal-green accent. It must feel like a
purpose-built instrument rather than a generic dark card.

The page uses a single centered converter panel. On wider screens, the
timestamp and date-time fields occupy adjacent columns with a `1:1.25` ratio.
On narrow screens, they stack vertically.

The timestamp field is a text input with a numeric input mode so that invalid
text can be validated explicitly. The date-time field uses
`datetime-local` with a one-millisecond step. A two-option segmented control
selects `Current time zone` or `UTC`. The active zone is displayed as an IANA
name such as `Asia/Shanghai`, with `UTC` shown for UTC mode.

The page initializes both fields to the current instant. Labels, focus states,
error messages, and control grouping remain usable with a keyboard and screen
reader.

## Terminal Dark Design System

### Design Principles

1. **Data first:** timestamps and calendar values have the strongest visual
   priority and always use tabular monospaced figures.
2. **One signal color:** green communicates focus, selection, and valid ready
   state. It is not used as decoration.
3. **Visible structure:** one-pixel borders and surface changes establish
   hierarchy without shadows, gradients, glass effects, or ornamental glow.
   The only glow is the small ready-status indicator and keyboard focus halo.
4. **Compact, not cramped:** the interface uses tool-like density while
   preserving clear grouping and accessible targets.

### Color Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--color-canvas` | `#080B0A` | Full-page background |
| `--color-surface` | `#101513` | Main converter panel |
| `--color-surface-raised` | `#161C19` | Inputs and grouped controls |
| `--color-border` | `#2B3531` | Dividers and default control borders |
| `--color-text` | `#EDF4F0` | Primary text and values |
| `--color-muted` | `#909C96` | Labels, metadata, and supporting text |
| `--color-accent` | `#63E69B` | Active segment, focus, and ready state |
| `--color-accent-ink` | `#07110B` | Text placed on the accent color |
| `--color-danger` | `#FF7B7B` | Invalid borders and error messages |

The primary text, muted text, signal color, and danger color must meet WCAG AA
contrast against every background on which they are used. Color never carries
meaning alone: active, focus, and invalid states also use shape, border, text,
or an accessible state attribute.

### Typography

No web fonts are downloaded, keeping the page fast and private.

- Display and explanatory text use
  `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- Values, labels, status, metadata, and segmented controls use
  `ui-monospace, "SFMono-Regular", Consolas, monospace`.
- The page title is `32px/32px`, weight `600`, with `-0.05em` tracking.
- Input values are `16px/24px`, weight `500`, with tabular figures.
- Body and supporting copy are `12px/18px`.
- Labels are `10px/14px`, weight `700`, uppercase, with `0.1em` tracking.
- Error messages are `11px/16px` and remain sentence case for readability.

The smallest text is reserved for non-essential metadata. Interactive labels
and errors never use the smallest metadata size.

### Spacing and Geometry

- The spacing scale is `4, 8, 12, 16, 24, 32, 48, 72px`.
- The converter has a maximum content width of `820px`.
- The desktop panel uses `32px` internal padding; mobile uses `18px`.
- Field groups use `16px` horizontal and `18px` vertical padding.
- Corners are square by default. Interactive controls may use at most a `4px`
  radius to retain the instrument-like character.
- All structural borders are `1px`. Keyboard focus adds a `3px` outer halo.
- Pointer targets are at least `40px` high on desktop and `44px` on touch-sized
  layouts.

### Layout and Hierarchy

The converter is vertically centered when the viewport is tall enough, but
falls back to normal document flow without clipping on short screens.

The desktop hierarchy is:

1. A compact top line with `EPOCH / CONVERTER` and a labeled ready state.
2. The `Unix Timestamp` title and short `milliseconds ↔ date.time`
   description.
3. The zone control aligned to the title block's right edge, with the exact
   IANA zone and UTC offset underneath.
4. The two synchronized fields in one bordered group.
5. A quiet metadata row stating `PRECISION: 1 MS` and `RANGE VALIDATED`.

At widths below `720px`, the title and zone control stack, followed by the two
fields. The timestamp field remains first. The page has at least `16px`
viewport gutters, never scrolls horizontally at `320px`, and allows long
values to scroll within their own input rather than being visually truncated.

### Component Specifications

**Ready status**

- Uses a `6px` signal-green dot plus the visible word `READY`.
- The dot may use a subtle green shadow no larger than `12px`.
- Invalid input changes the word to `CHECK INPUT`; it does not turn the entire
  interface red.

**Time-zone segmented control**

- Contains exactly `LOCAL` and `UTC`.
- The selected segment uses the accent background and accent-ink text.
- The unselected segment uses muted text on the canvas color.
- `aria-pressed` exposes selection, arrow keys move between options, and the
  exact active zone appears below as text such as
  `Asia/Shanghai · UTC+08:00`.

**Input group**

- Both fields share one outer border to express bidirectional equivalence.
- Each field has an uppercase label on the left and a compact type or zone tag
  on the right.
- Inputs use raised-surface backgrounds, primary text, monospaced tabular
  figures, and a visible text caret.
- Native date-time UI adopts `color-scheme: dark`; browser calendar affordances
  must remain visible.

**Validation message**

- Invalid fields use a danger border and an inline sentence below the field.
- The message is connected with `aria-describedby`, and `aria-invalid` is set.
- The message states the correction, for example
  `Enter an integer in milliseconds.` It does not blame the user or expose
  internal implementation details.

### Interaction States

- Default controls use the standard border token.
- Hover strengthens the border to the muted token without moving the control.
- Keyboard focus uses an accent border and a `3px` translucent accent halo.
- Active segmented controls use the solid accent fill.
- Invalid inputs use the danger border and inline message; focus remains
  separately visible.
- Disabled styling is not needed because the initial release has no disabled
  controls.

All state transitions last `120–160ms` and are limited to color, border, and
opacity. The interface has no entrance animation or continuous blinking.
`prefers-reduced-motion: reduce` removes non-essential transitions.

### Content Style

The compact interface uses English technical labels to match common Unix and
developer-tool terminology: `Milliseconds`, `Date & time`, `LOCAL`, `UTC`,
and `READY`. Labels stay short and consistent. The IANA zone name and UTC
offset are generated data and are not abbreviated beyond the standard zone
identifier.

### Accessibility

- Semantic labels remain visible; placeholders never replace labels.
- The segmented control, inputs, status, and errors are operable and
  understandable with a keyboard and screen reader.
- Focus is never removed and is always visible on the dark surfaces.
- Status and validation updates use a restrained `aria-live` region.
- The DOM order matches the visual and keyboard order.
- The layout supports 200% browser zoom without loss of content or operation.
- Automated contrast and markup checks complement keyboard and responsive
  manual verification.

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
entry point exist. UI checks cover the required semantic labels, zone state,
error linkage, and design tokens. Manual verification covers keyboard use,
dark native date-time controls, `320px` responsive behavior, 200% zoom, and
reduced motion. Deployment runs the complete test suite before uploading the
Pages artifact.

## Deployment

The local repository uses the `main` branch and is published as the public
GitHub repository `abop/online-tools`. A GitHub Actions workflow runs tests on
pushes to `main`, uploads the static repository files, and deploys them through
GitHub Pages. The repository's Pages source must be set to GitHub Actions.

GitHub CLI authentication must be restored before the repository can be
created, pushed, and configured remotely.
