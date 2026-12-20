# Gama Craft

A static studio homepage and the Route in Motion product page. No build step is required.

## Local preview

Run `python -m http.server 4173 --bind 127.0.0.1` from this directory, then open http://127.0.0.1:4173.

- `index.html`: page content and accessible navigation
- `site-layout.css`: shared page width, sticky header, and company logo alignment
- `styles.css`: responsive layout, graphics, and reduced-motion support
- `app.js`: mobile navigation, scrolling banner controls, Unity comparison dialog, and email copy
- `images/brand-mark.png`: supplied transparent logo
- `images/kiln-night.png`: original AI-generated kiln artwork for the homepage
- `images/unity-outlines-and-meshes.webp`: OSM building outlines and Unity models from the Mechureal development notes
- `route-in-motion/`: product page and editor screenshots
- `route-studio/`: legacy links and redirects
- `fonts/`: locally hosted Pretendard Variable and Barlow Condensed Black with their licenses

The contact link opens an email draft. The website does not send email.

When changing `styles.css` or `app.js`, update its `?v=` value in `index.html` in the same commit. Use the first 12 characters of the file's SHA-256 hash with LF line endings so cached assets stay paired with the corresponding markup.

The isolated `gamacraft-redline/` folder holds the private Sites deployment copy and its hosting manifest. When updating that copy, include `index.html`, `site-layout.css`, `styles.css`, `app.js`, `preview.png`, `images/`, `fonts/`, and the `route-in-motion/` and `route-studio/` directories in `dist/`.
