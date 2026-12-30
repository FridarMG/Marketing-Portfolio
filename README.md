# Marketing-Portfolio
Professional portfolio showcasing SEO, digital marketing strategy, demand generation, conversion optimisation and selected case studies.

## Static page metadata

Add a folder with an index.html under public and register its trailing-slash path
in scripts/pages.json. Provide a unique title and description. Optional fields
include canonical (another registered path), robots, type, image (a root-relative
WebP hero screenshot) and alt. Without an image the canonical page or homepage
provides the preview. Keep page stylesheets, scripts and JSON-LD in the HTML.
Run `python3 scripts/heads.py` and commit the regenerated HTML and sitemap.
Verify with `python3 scripts/heads.py --check` and `node --test`.

Production serves static files. Cloudflare manages analytics separately.
Reserve the analytics section in the generator for any approved future tags.
The staging Worker overrides robots metadata, headers and robots.txt.
Wrangler runs `node staging/build.mjs` from the project root via the staging
configuration's build hook. The generated `staging/.wrangler/staging-public/`
omits both sitemaps, the sitemap stylesheet and all footer links to the sitemap.
