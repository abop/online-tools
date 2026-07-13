# Favicon Design

## Goal

Add a recognizable favicon to the Unix Timestamp Converter while preserving
the approved Terminal Dark design system and the site's dependency-free static
architecture.

## Visual Design

The favicon is a square SVG containing a minimal clock outline. It uses only
existing design tokens:

- Canvas background: `#080B0A`.
- Structural border and clock outline: `#2B3531` and `#63E69B`.
- Clock hands: `#63E69B`.
- Square outer geometry with no gradient, shadow, text, or animation.

The clock face and hands must remain distinct at a rendered size of `16x16`.
The hands show an intentionally asymmetric time so the mark is not mistaken
for a plus sign.

## Integration

Create `favicon.svg` at the static site root and reference it from
`index.html` with an SVG favicon link. No build step, JavaScript, external
asset, or raster fallback is added.

## Testing

Extend the existing page test to verify that:

- `index.html` declares `favicon.svg` as an SVG icon.
- The icon file exists and contains an accessible SVG document.
- The icon uses the approved canvas and accent colors.

Run the complete test suite before committing and again before deployment.
