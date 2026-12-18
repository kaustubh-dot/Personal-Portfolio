# Kaustubh Upadhya — Portfolio

Static portfolio built with HTML, CSS, JavaScript, Three.js, and GSAP. The homepage has a comic city scene, selected projects, Side Quests, About, and contact links. Each project opens a dedicated detail page.

## Branches

- main: deployed version.
- all-changes: current portfolio development.

## Run and build

Run npm run dev, then open http://localhost:5500. Python must be available for the local server.

Run npm run build to generate public/ with the homepage, project pages, assets, and robots.txt. Build output is generated and should not be committed.

## Edit content

- index.html: homepage content and project links.
- assets/: homepage styles, scripts, illustrations, and résumé.
- projects/project-01.html through project-03.html: project content, currently placeholders.
- projects/assets/: shared project styles, interactions, and artwork.

Replace placeholder copy and media in the corresponding HTML pages when real project details are available. Keep image dimensions accurate to avoid layout shifts.

The site supports reduced motion. The loader and logo cameo work independently of the animation CDNs; page content remains available without JavaScript.

## Dark mode

The icon button next to Résumé toggles a Venom-inspired dark theme (saved in localStorage). The switch uses the View Transitions API with a bottom-left to top-right symbiote mask (`assets/images/symbiote-mask.webp`, lazily decoded), falling back to an instant swap. Theme code lives in `assets/js/venom-theme.js` and `assets/css/venom-theme.css`.

## Performance notes

- The WebGL scene renders at most ~60fps and only lowers its pixel ratio on devices that sustain under ~30fps.
- Only the active theme's building textures are built at startup; the pointer trail loop sleeps when the pointer is idle.
- Large images are WebP; the symbiote mask is decoded when the browser is idle or the toggle is hovered/focused.

## Face reveal experiment

The Behind the mask section shows a comic Spider-Man illustration. Hover over the head to reveal a Peter Parker demo face through a liquid trail, or click/tap to toggle the full face. The component supports keyboard controls and reduced motion. See [component usage and validation](docs/face-reveal.md).
