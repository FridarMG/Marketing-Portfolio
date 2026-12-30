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

## Static header

Keep one `<!-- GLOBAL HEADER START -->` and `<!-- GLOBAL HEADER END -->`
pair between the skip link and main content. Edit `scripts/header.html` and
`scripts/pages.json`, then run `python3 scripts/heads.py` and
`node scripts/components.mjs`. Commit the resulting source with the inputs.
Run both commands with `--check` and run `node --test` before pushing.
The staging build checks the generated HTML before copying assets.

Set `navLabel` and numeric `navOrder` for a top-level link. For a dropdown
directory, also set `navOverview` to the directory link text. Give its children
a matching `navGroup` equal to the directory label and their own labels and
orders. Empty groups are hidden. Omit navigation fields for footer-only pages.
Use `navHref` for a root-relative destination override and `navButton` for
the Contact style. Redirects, alternate canonicals, noindex pages and entries
with `published: false` are excluded from header generation and navigation.
Keep drafts outside public until release, as this only controls navigation.

## Global footer

Edit identity, copyright wording and professional details in
`scripts/footer.html`. Keep its template placeholders and style the shared
components in `public/assets/css/global-navigation.css`. Each published page
needs one pair of `<!-- GLOBAL FOOTER START -->` and `<!-- GLOBAL FOOTER END -->`
markers after the main content. Give the body `id="top"` for the footer name's
back-to-top link. The component build supplies the current UTC year.

Use the same trailing-slash entries in `scripts/pages.json` for both menus.
Footer links always use the registered page path.

- Set `footerGroup` to `About`, `Expertise`, `Portfolio` or `Legal`. Change the
  order of sections in `footerGroups` in `scripts/components.mjs`. Groups with
  no eligible links disappear automatically.
- Set `footerLabel` to override `navLabel` or, if absent, the page title.
  Set numeric `footerOrder` to override `navOrder`. Lower numbers appear first.
- Children whose `navGroup` matches a dropdown directory's `navLabel` inherit
  its footer group. New case studies need only their usual header metadata.
  Set `footerGroup` to false to opt out, or specify another group to move a link.
  Pages without a direct or inherited group stay out of the footer.
- To publish an expertise or service page, add its real index.html and register
  its metadata with `"footerGroup": "Expertise"`, a short `footerLabel` and
  a numeric `footerOrder`. Add header fields only if needed. Remove
  `published: false` when ready. Keep unpublished content out of deployable
  assets. Navigation filtering does not restrict direct access to files.

Regenerate and validate both components from the repository root.

```sh
python3 scripts/heads.py
node scripts/components.mjs
python3 scripts/heads.py --check
node scripts/components.mjs --check
node --test
node staging/build.mjs
```

Commit the templates, registry and regenerated source together. The production
source includes the sitemap. The staging build removes its entire list item
and checks for remaining sitemap references before deployment.

## Shared enquiry form

Edit `scripts/enquiry.html` and regenerate with `node scripts/components.mjs`.
Include a single `<!-- GLOBAL ENQUIRY START -->` and `<!-- GLOBAL ENQUIRY END -->`
pair before the closing body tag on new pages. On the homepage the pair belongs
inside the consultation layout so the same form can also display inline.

The homepage registry entry owns the Contact `navAction`. Use `href="/#contact"`
to open the dialog on any page. Plain `#contact` links retain their local anchor
behaviour, including the homepage pricing selections. The former Contact URLs
redirect to the homepage section. Without JavaScript the section offers email.

`public/assets/js/enquiry.js` starts Turnstile on the homepage and on first
opening elsewhere. Keep the service options aligned with the Worker. Calendar
opens only after the Worker confirms a verified enquiry and email delivery.
