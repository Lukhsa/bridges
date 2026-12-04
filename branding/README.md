# Approved low-poly branding

The owner selected D2: three floating islands connected by orange bridges.

- `logo-mark-1024.png`: transparent logo, keep its aspect ratio.
- `app-icon-1024.png`: opaque full-bleed square icon, no baked rounded corners.
- `play-store-icon-512.png`: store-ready 512px PNG.
- `../public/brand/`: optimized visible logo, favicon PNGs, Apple touch icon, and standard/maskable manifest icons.
- `../public/favicon.ico`: 16/32/48px Windows icon container.
- `../public/favicon.svg`: self-contained SVG wrapper for clients that previously loaded this path.
- `../public/site.webmanifest`: home-screen metadata only; no service worker or new offline caching.

Original transparent artwork and Android adaptive, themed and legacy launcher resource packs live in https://github.com/Lukhsa/bridges-android/tree/main/branding . Android resources are staged there for integration with the native app. Background color: #07172f. Do not regenerate the approved design.

Web headers pair the mark with live accessible title text. Bridges standalone HTML embeds its logo and favicon so it still works without a server.
