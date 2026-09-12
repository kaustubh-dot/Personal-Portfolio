# Face reveal experiment

Branch: `codex/face-hover-experiment`, based on `all-changes` at `637b9ab`.

The Behind the mask section starts with a masked Spider-Man illustration. Moving a mouse or pen over it reveals the demo face through a soft circular mask. Click to keep the face visible; click again to restore the mask. On touch devices, tap to toggle. Enter and Space toggle the focused button; Escape or moving keyboard focus away restores the mask. Vertical swipes still scroll the page.

## What was extracted

Both references inspired the interaction, with an independent implementation here:

- [Spydyy portfolio](https://spydyy-portfolio.vercel.app/): two image layers with a cursor-following radial CSS mask, animated with GSAP.
- [Lando Norris](https://landonorris.com/): a more elaborate WebGL scene with head/helmet assets and shader-driven cursor/noise reveal.

This experiment reproduces the two-layer reveal, not Lando's full 3D rendering or fluid shader. It uses CSS masks and a small, dependency-free JavaScript controller. No reference site's code, portraits, or models are shipped.

## Files

- `assets/js/face-reveal.js`: input handling and mask animation; works independently of Three.js and GSAP.
- `assets/css/face-reveal.css`: reusable `.face-reveal` styles followed by portfolio-specific placement.
- `assets/images/face-masked.svg`: default Spider-Man illustration.
- `assets/images/face-normal.svg`: revealed fictional face, not a likeness of Kaustubh.
- `index.html`: Behind the mask section integration.

## Use your own portraits

Replace the two image sources in `index.html`. The first image is the default; `.face-reveal__alternate` is revealed on interaction. Use two images with the same dimensions, head position, crop, background, and lighting. Update the width/height attributes to match the real images, the button's accessible label, and the demo caption. An edited copy of the original photo gives the best alignment.

The shipped SVG demo artwork was authored locally for this experiment. The image-generation attempt produced no usable asset.

## Reuse elsewhere

Load the CSS and JS once, then add a native button with two images. Load the script with `defer`, or after the markup. Every `[data-face-reveal]` present at initialization gets its own controller. Dynamic mounting/unmounting is outside this static-site component's scope.

```html
<link rel="stylesheet" href="assets/css/face-reveal.css">
<script src="assets/js/face-reveal.js" defer></script>

<button class="face-reveal" data-face-reveal type="button" disabled
        aria-label="Reveal the face behind the mask" aria-pressed="false">
  <img class="face-reveal__image" src="assets/images/face-masked.svg"
       width="480" height="560" alt="Masked portrait" draggable="false">
  <img class="face-reveal__image face-reveal__alternate"
       src="assets/images/face-normal.svg" width="480" height="560"
       alt="" aria-hidden="true" draggable="false">
</button>
```

Constrain the containing element's width. The base image establishes the aspect ratio. The default `disabled` attribute prevents an unusable control until the alternate image loads. Without JavaScript, or if the alternate image fails, the default portrait stays visible.

The radius is 44% of the button width, with a 65% solid center and a feathered edge. Change the multiplier in `update()` and the CSS gradient stops to tune it. Position and radius ease toward the pointer using a time-based 65 ms response. Animation stops when settled or reset. Reduced-motion preference and browsers without CSS masks get an immediate full-image swap.

## Validation

Checked in desktop Chrome and Chrome mobile emulation: mouse movement, leave/reset, pin/unpin, Enter/Space/Escape, blur reset, touch taps, vertical touch scrolling without accidental toggles, reduced motion, failed alternate image, no-JavaScript fallback, simulated lack of CSS-mask support, and horizontal overflow. The face control remains excluded from the existing comic web-shot behavior by `all-changes`' button guard. Physical iOS/Safari testing remains a useful follow-up.

Run `npm run dev` for a local preview at `http://localhost:5500`. Run `npm run build` to include the feature and assets in `public/`.
