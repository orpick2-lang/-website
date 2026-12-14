# B.Y Group website handoff

Source revision: cc6d2a4. This export matches the latest private preview and includes 548 generated HTML pages, including 421 project pages.

## Preview locally

From the extracted folder, run:

    python -m http.server 8080 --directory dist

Open http://localhost:8080/. Use a local server because the site uses root-relative links.

## Edit and rebuild

- `build.py` contains the shared page templates, navigation, contact popup and page generation.
- `content.py`, `navigation.py` and the JSON files contain the published content and directory data.
- `dist/assets/site.css` and `dist/assets/site.js` are the shared stylesheet and scripts. Edit these files directly.
- The generated HTML is in `dist/`. Regenerate after edits to the templates or content. Direct changes to generated HTML are replaced on rebuild.

Python 3.10 or newer:

    python -m pip install -r requirements.txt
    python build.py

All data needed for rebuilding is bundled. The historical acquisition script `assets.py` is optional and depends on temporary WordPress exports from the original project. The downloaded assets already used by the site are under `dist/assets/`.

## Boundaries for further edits

Preserve the current project paths, canonical URLs, category assignments, existing FAQ text, and each project's media. The preview is Hebrew RTL with English project pages, a right-side menu, a dark header, light page surfaces, and mobile-specific call actions.

The original WordPress media URLs, YouTube embeds and the preview contact form depend on internet access. The default build emits preview noindex directives. Production output is a separate build target and needs the existing BY lead backend and a deployment review.
