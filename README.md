# muanai.github.io

Personal portfolio of **Muanai Khalifah Revindo**, hosted on GitHub Pages at [muanai.github.io](https://muanai.github.io/).

Built with plain HTML and vanilla JavaScript — no frameworks, bundlers, or build steps.

## Highlights

- **Hero & Ticker** (`assets/js/hero-shader.js`, `assets/js/hero-reaction-front.js`, `assets/js/hero-ticker.js`) — Canvas shader backdrop, interactive reaction card, and continuous experience ticker.
- **Projects & Experience** (`index.html`, `assets/js/index.js`) — Tabbed project explorer across Risk Intelligence, Operational Analytics, Computer Vision, and NLP, with live [BASA](https://muanai.github.io/basa) PyPI download counts synced from Pepy.
- **Skills** (`assets/js/hairline-figures.js`) — Isometric hairline SVG figures paired with technical stack cards.
- **Interactive 3D About Book** (`assets/js/about-book.js`) — Turning-page booklet featuring a pop-up cassette player (with a synthesized 80s intro loop), perforated artwork stamps (`assets/stamps/`), a fanned three-ticket stack, and hover image previews (`assets/about/*.webp`).
- **Footer** (`assets/js/footer-garden.js`) — Interactive quote garden with patterned butterflies above a monochrome Bayer-dithered mountain ridgeline.

## Structure

```text
.
├── index.html                  # Main portfolio page
├── 404.html                    # Custom 404 page
├── assets/
│   ├── about/                  # WebP hover-preview images for the About book
│   ├── certifications/         # Certificate previews & PDFs
│   ├── css/                    # Main & 404 stylesheets
│   ├── exp/                    # Experience card artwork
│   ├── js/                     # Vanilla JS modules (book, garden, hairline, shader, etc.)
│   ├── logos/                  # Company & project logos
│   ├── projects/               # Project preview images
│   └── stamps/                 # Postage stamp artwork
├── book-page-curl.html         # Standalone About book prototype
├── type-garden-footer.html     # Standalone quote garden & dithered ridgeline prototype
└── hairline-*.html             # Standalone isometric hairline figure prototypes
```

## Local Development

No install or build step is required. Serve the root directory with any static file server (for example, Python's built-in server):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.
