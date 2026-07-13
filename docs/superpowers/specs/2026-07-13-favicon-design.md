# Favicon Design

## Goal

Add a recognizable favicon to the Unix Timestamp Converter while preserving
the approved Terminal Dark design system and the site's dependency-free static
architecture.

## Visual Design

The favicon is a square SVG using the approved **D · Precision Marks** clock
concept. It uses only existing design tokens:

- Canvas background: `#080B0A`.
- Four corner registration marks: `#2B3531`.
- Clock hands and square center pivot: `#63E69B`.
- Square outer geometry with no gradient, shadow, text, or animation.

The mark deliberately omits a complete clock circle. Four open corner marks
frame the centered hands, giving the icon the precise, developer-tool quality
of a targeting reticle while preserving a readable clock silhouette. The
hands show an intentionally asymmetric time so the mark is not mistaken for a
plus sign. All elements must remain distinct at a rendered size of `16x16`.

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
