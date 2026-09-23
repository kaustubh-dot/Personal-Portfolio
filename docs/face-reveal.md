# Face reveal experiment

Branch: `codex/face-hover-experiment`, based on `all-changes` at `637b9ab`.

The Behind the mask section shows the approved comic Spider-Man illustration at up to 560 CSS pixels wide. Its checkerboard background is hidden by an independent SVG silhouette, exposing the existing page background. The visible caption and source/demo text have been removed at the user's request.

## Interaction

Mouse or pen movement over the measured head contour reveals the temporary Peter Parker face through a connected liquid trail. The leading area is roughly a quarter of the head width; recent drops form a tail that dissipates over 900 ms. Each drop has its own lifetime and eases to zero size; moving away or re-entering elsewhere leaves earlier drops intact. An opened leading area finishes receding independently when movement resumes. A fixed pool of 96 drops bounds the work, with slots reserved for outgoing leading areas; rapid input cannot evict a visible drop. An SVG blur merges those points into a continuous liquid edge. A final discrete alpha threshold keeps the revealed pixels fully opaque, preventing the mask and web lines underneath from blending into the photograph during movement. The filter outputs white RGB so alpha and luminance compositing agree. The filter is bounded to the head region.

Pausing starts opening the whole face after 420 ms. Click or tap to pin the full face; click or tap again to restore the mask. Enter and Space toggle, Escape resets, and blur, resize, page hiding or leaving the viewport resets the effect. Vertical touch swipes scroll without pinning. Reduced motion uses an immediate face reveal without a moving trail. Rendering stops once the effect settles.

Pointer positions use the SVG screen transform's inverse, so head tracking accounts for scaled or rotated ancestors. Hovering the torso does not activate the face. A matching SVG clip path limits pointer hit testing to the visible illustration, so clicks in its transparent margins reach the page and produce the usual comic bursts. The large global cursor ring is hidden while tracking the head; the pointer dot remains.

## Face alignment

The original photograph and illustrated mask have different silhouettes. Simply overlaying the smaller photograph left red mask wedges along the cheeks and temples. `spiderman-face-map.json` maps the temporary photographic head into the measured illustration contour, including the lower jaw. The browser aligns it once in a canvas using full integer-height destination rows, then uses that texture inside the same SVG contour for all reveal states. The original illustration is never warped or recolored.

Fractional overlapping destination rows caused the in-app browser to generate face pixels at 224/255 alpha while standalone Chrome generated 255/255. Integer-height rows eliminate that rasterization difference and preserve opaque face pixels.

The alternate remains an upscaled photographic demo with limited source resolution. A matching illustrated unmasked portrait or the user's own approved portrait can replace it later.

## Files

- `assets/js/face-reveal.js`: alignment, contour hit testing, bounded SVG trail and input handling. No GSAP or Three.js dependency.
- `assets/css/face-reveal.css`: transparent illustration placement and responsive layout.
- `assets/images/spiderman-comic-chest.png`: approved 700 × 700 crop, byte-identical to the preview.
- `assets/images/spiderman-comic-silhouette.svg`: transparent outer silhouette of the illustration.
- `assets/images/spiderman-face-map.json`: head contour and scanline correspondence to the demo photograph.
- `assets/images/spiderman-portrait-pair.jpg`: original temporary Peter Parker source sheet.
- `index.html`: the Behind the mask component.

## Provenance and quality

The user supplied and approved the [comic illustration from FAVPNG](https://favpng.com/png_view/spiderman-standing-superhero-in-red-and-blue-costume-illustration-png/GWwhkQiL). The 820 × 1400 JPG was cropped at x=100..799, y=20..719 and saved as lossless PNG. Its retained decoded pixels are unchanged. Background removal is performed by a separate display mask, not by editing those pixels.

The [existing Peter Parker source](https://favpng.com/png_view/spider-woman-spider-man-homecoming-film-series-youtube-costume-suit-png/H3x7qnpE) supplies the temporary alternate. That source labels it Editorial Use. These notes record provenance, not a broader rights grant. No reference-site code or imagery from the Spydyy or Lando Norris portfolios is shipped.

## Reuse

Load the CSS and deferred JS. Use a native disabled button with `data-face-reveal` and `data-face-geometry` pointing at the matching contour/mapping JSON. Inside `.face-reveal__art`, put the default image in `.face-reveal__frame`. Add a hidden same-origin image with `data-face-source` for the alternate photograph. The controller creates the SVG layer and enables the button only after both the mapping and source image load. Source or mapping failures retain the default illustration with the control disabled. Without JavaScript, the default illustration remains.

The optional `silhouette` path defines the illustration outline used for pointer hit testing. Each geometry row contains `[targetY, targetLeft, targetRight, sourceY, sourceLeft, sourceRight]`; `path` defines the same closed head contour. A different portrait requires a matching map, rather than reusing this Spider-Man-specific geometry.

## Validation

Checked trail continuity across re-entry and rapid movement, transparent-margin clicks, fully opaque face texture, matching settled-hover and pinned-face pixels, and the cheek and jaw pixels that previously remained red, actual-path trail generation, full-face settling, idle render shutdown, head-only hit testing, scaled/rotated left cheek/right cheek/jaw tracking, keyboard pin/reset, touch taps, reduced motion, caption removal and responsive overflow. The lossless default image remains unchanged. The build includes all required assets.

Run `npm run dev` for local preview on port 5500 and `npm run build` to create `public/`.
